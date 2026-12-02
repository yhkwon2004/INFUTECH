package com.infuretro.server.config;

import java.util.List;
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
                if (acc == null) return message;
                if (StompCommand.CONNECT.equals(acc.getCommand())) {
                    String h = acc.getFirstNativeHeader("Authorization");
                    if (h == null || !h.startsWith("Bearer ")) throw new IllegalArgumentException("인증 토큰이 필요합니다");
                    Jwt t = jwt.decoder().decode(h.substring(7));
                    var auth = new UsernamePasswordAuthenticationToken(t, null,
                            List.of(new SimpleGrantedAuthority("ROLE_" + t.getClaimAsString("role"))));
                    acc.setUser(auth);
                } else if (StompCommand.SUBSCRIBE.equals(acc.getCommand())) {
                    if (!(acc.getUser() instanceof UsernamePasswordAuthenticationToken a) || !(a.getPrincipal() instanceof Jwt t))
                        throw new IllegalArgumentException("인증되지 않은 구독");
                    String dest = acc.getDestination() == null ? "" : acc.getDestination();
                    String role = t.getClaimAsString("role");
                    if ("PATIENT".equals(role)) {
                        String own = "/topic/patient/" + t.getSubject().split(":")[1];
                        if (!dest.equals(own)) throw new IllegalArgumentException("구독 권한 없음: " + dest);
                    } else if (dest.startsWith("/topic/ward/") || dest.startsWith("/topic/alerts/")) {
                        String ward = dest.substring(dest.lastIndexOf('/') + 1);
                        if (!ward.equals(t.getClaimAsString("ward"))) throw new IllegalArgumentException("다른 병동 구독 불가");
                    }
                }
                return message;
            }
        });
    }
}
