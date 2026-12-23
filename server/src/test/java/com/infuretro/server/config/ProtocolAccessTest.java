package com.infuretro.server.config;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.infuretro.server.domain.Nurse;
import com.infuretro.server.repo.NurseRepo;
import com.infuretro.server.repo.PatientRepo;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.messaging.Message;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageBuilder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;

class ProtocolAccessTest {
    private Jwt ticket(String sub, String role) {
        return Jwt.withTokenValue("test").header("alg", "none").subject(sub).claim("role", role)
                .claim("ward", "3A").expiresAt(Instant.now().plusSeconds(120)).build();
    }

    @Test void validatesCurrentAdmissionRoleAndWard() {
        var patients = mock(PatientRepo.class);
        var nurses = mock(NurseRepo.class);
        var validator = new SessionAccount(nurses, patients);
        when(patients.existsByIdAndDischargedAtIsNull(12L)).thenReturn(true, false);
        when(nurses.existsByIdAndWardIdAndRole(5L, "3A", Nurse.Role.NURSE)).thenReturn(true, false);
        assertFalse(validator.validate(ticket("patient:12", "PATIENT")).hasErrors());
        assertTrue(validator.validate(ticket("patient:12", "PATIENT")).hasErrors());
        assertFalse(validator.validate(ticket("nurse:5", "NURSE")).hasErrors());
        assertTrue(validator.validate(ticket("nurse:5", "NURSE")).hasErrors());
        assertTrue(validator.validate(ticket("patient:12", "NURSE")).hasErrors());
        assertTrue(validator.validate(ticket("nurse:5", "PATIENT")).hasErrors());
    }

    @ParameterizedTest
    @ValueSource(strings = {"HEAD", "NURSE"})
    void nursesOnlyReceiveWardAndAlertTopicsForTheirOwnWard(String role) {
        var access = TopicAccess.forToken(ticket("nurse:5", role));
        assertTrue(access.allows("/topic/ward/3A"));
        assertTrue(access.allows("/topic/alerts/3A"));
        assertFalse(access.allows("/topic/patient/5"));
        assertFalse(access.allows("/topic/ward/3B"));
        assertFalse(access.allows("/topic/alerts/3B/3A"));
        assertFalse(access.allows("/topic/ward/*"));
        assertFalse(access.allows("/queue/3A"));
    }

    @Test void patientOnlyReceivesOwnStatusAndExpiredTopicsAreBlocked() {
        var access = TopicAccess.forToken(ticket("patient:12", "PATIENT"));
        assertTrue(access.allows("/topic/patient/12"));
        assertFalse(access.allows("/topic/patient/13"));
        assertFalse(access.allows("/topic/ward/3A"));
        assertFalse(access.allows("/topic/alerts/3A"));
        assertFalse(new TopicAccess(access.destinations(), Instant.EPOCH).allows("/topic/patient/12"));
        assertThrows(IllegalArgumentException.class, () -> TopicAccess.forToken(ticket("patient:12", "OTHER")));
    }

    private static class Registration extends ChannelRegistration {
        ChannelInterceptor interceptor() { return getInterceptors().getFirst(); }
    }

    private Message<byte[]> frame(StompCommand command) {
        var headers = StompHeaderAccessor.create(command);
        headers.setSessionId("test-session");
        headers.setLeaveMutable(true);
        if (command == StompCommand.CONNECT) headers.setNativeHeader("Authorization", "Bearer test");
        else headers.setDestination("/topic/patient/12");
        return MessageBuilder.createMessage(new byte[0], headers.getMessageHeaders());
    }

    @Test void subscriptionsRequireConnectAndClientsCannotPublishOrSendAfterDisconnect() {
        var jwt = mock(JwtService.class);
        var decoder = mock(JwtDecoder.class);
        when(jwt.decoder()).thenReturn(decoder);
        when(decoder.decode("test")).thenReturn(ticket("patient:12", "PATIENT"));
        var config = new WebSocketConfig(jwt, mock(AppProperties.class));
        var in = new Registration();
        var out = new Registration();
        config.configureClientInboundChannel(in);
        config.configureClientOutboundChannel(out);
        var subscribe = frame(StompCommand.SUBSCRIBE);
        var message = frame(StompCommand.MESSAGE);
        assertThrows(IllegalArgumentException.class, () -> in.interceptor().preSend(subscribe, null));
        var auth = frame(StompCommand.CONNECT);
        in.interceptor().preSend(auth, null);
        assertNull(StompHeaderAccessor.wrap(auth).getFirstNativeHeader("Authorization"));
        assertSame(subscribe, in.interceptor().preSend(subscribe, null));
        assertThrows(IllegalArgumentException.class, () -> in.interceptor().preSend(frame(StompCommand.SEND), null));
        assertSame(message, out.interceptor().preSend(message, null));
        in.interceptor().preSend(frame(StompCommand.DISCONNECT), null);
        assertNull(out.interceptor().preSend(message, null));
    }
}
