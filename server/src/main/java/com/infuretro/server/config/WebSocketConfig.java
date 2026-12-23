package com.infuretro.server.config;

import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.SimpMessageType;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

/**
 * STOMP over WebSocket. 웹은 네이티브 WebSocket(/ws), 구형 환경은 SockJS(/ws-sockjs).
 * CONNECT 프레임의 Authorization: Bearer 토큰을 검증하고, 환자는 자기 토픽만 구독할 수 있다.
 */
@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {
    private final JwtService jwt;
    private final AppProperties props;
    private final Map<String, TopicAccess> sessions = new ConcurrentHashMap<>();

    private final org.springframework.scheduling.TaskScheduler heartbeat;

    public WebSocketConfig(JwtService jwt, AppProperties props) {
        this.jwt = jwt; this.props = props;
        var s = new org.springframework.scheduling.concurrent.ThreadPoolTaskScheduler();
        s.setPoolSize(1); s.setThreadNamePrefix("ws-heartbeat-"); s.initialize();
        this.heartbeat = s;
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry r) {
        String[] origins = props.corsOrigins().toArray(String[]::new);
        r.addEndpoint("/ws").setAllowedOriginPatterns(origins);
        r.addEndpoint("/ws-sockjs").setAllowedOriginPatterns(origins).withSockJS();
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry r) {
        r.enableSimpleBroker("/topic", "/queue").setHeartbeatValue(new long[]{10000, 10000}).setTaskScheduler(heartbeat);
        r.setApplicationDestinationPrefixes("/app");
    }

    @Override
    public void configureClientInboundChannel(ChannelRegistration reg) {
        reg.interceptors(new ChannelInterceptor() {
            @Override
            public Message<?> preSend(Message<?> message, MessageChannel channel) {
                StompHeaderAccessor acc = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
                if (acc == null || acc.getMessageType() == SimpMessageType.HEARTBEAT) return message;
                String id = acc.getSessionId();
                if (id == null) throw new IllegalArgumentException("세션 없음");
                StompCommand cmd = acc.getCommand();
                if (cmd == StompCommand.CONNECT || cmd == StompCommand.STOMP) {
                    String h = acc.getFirstNativeHeader("Authorization");
                    if (h == null || !h.startsWith("Bearer ")) throw new IllegalArgumentException("인증 토큰이 필요합니다");
                    Jwt t = jwt.decoder().decode(h.substring(7));
                    if (sessions.putIfAbsent(id, TopicAccess.forToken(t)) != null)
                        throw new IllegalArgumentException("중복 연결");
                    acc.removeNativeHeader("Authorization");
                    acc.setUser(new UsernamePasswordAuthenticationToken(t.getSubject(), null,
                            List.of(new SimpleGrantedAuthority("ROLE_" + t.getClaimAsString("role")))));
                } else if (cmd == StompCommand.DISCONNECT) {
                    sessions.remove(id);
                } else if (cmd == StompCommand.SUBSCRIBE) {
                    TopicAccess access = sessions.get(id);
                    if (access == null || !access.allows(acc.getDestination()))
                        throw new IllegalArgumentException("구독 권한 없음");
                } else if (cmd != StompCommand.UNSUBSCRIBE) {
                    // 환자 호출과 간호사 확인은 REST에서만 변경한다. 클라이언트의 직접 방송을 거절한다.
                    throw new IllegalArgumentException("지원하지 않는 메시지");
                }
                return message;
            }
        });
    }

    @Override
    public void configureClientOutboundChannel(ChannelRegistration reg) {
        reg.interceptors(new ChannelInterceptor() {
            @Override
            public Message<?> preSend(Message<?> message, MessageChannel channel) {
                var headers = message.getHeaders();
                if (SimpMessageHeaderAccessor.getMessageType(headers) != SimpMessageType.MESSAGE) return message;
                String id = SimpMessageHeaderAccessor.getSessionId(headers);
                TopicAccess access = id == null ? null : sessions.get(id);
                // 연결 중에도 토큰이 만료되면 전달을 중단한다.
                return access != null && access.allows(SimpMessageHeaderAccessor.getDestination(headers)) ? message : null;
            }
        });
    }
}
