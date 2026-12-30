package com.infuretro.server.web;

import com.infuretro.server.domain.Patient;
import com.infuretro.server.repo.PatientRepo;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class PatientPhoneTest {
    @ParameterizedTest
    @ValueSource(strings = {"01012345678", "010 1234 5678", "+82 10-1234-5678", "+82 (0)10‑1234‑5678"})
    void admissionAndLoginAgree(String value) {
        assertEquals("010-1234-5678", PatientPhone.forRegistration(value));
        assertEquals(PatientPhone.canonical(value).orElseThrow(), PatientPhone.forRegistration(value));
        assertTrue(PatientPhone.variants(PatientPhone.forRegistration(value)).contains("01012345678"));
    }

    @Test void invalidOrOptionalInput() {
        assertNull(PatientPhone.forRegistration(" "));
        assertEquals("011-123-4567", PatientPhone.forRegistration("0111234567"));
        for (var input : List.of("01012345678x", "+1 01012345678", "01012345678 01012345678"))
            assertThrows(ResponseStatusException.class, () -> PatientPhone.forRegistration(input));
    }

    @Test void admissionRequiresAnAssignedBed() {
        var controller = new PatientController(null, null, null, null, null, null, null, null, null);
        var request = new PatientController.AdmitReq("가상", null, null, null, null, null, null, null);
        var error = assertThrows(ResponseStatusException.class, () -> controller.admit(request, null));
        assertEquals(400, error.getStatusCode().value());
    }

    @Test void ambiguousLoginDoesNotChooseAPatient() {
        var repo = mock(PatientRepo.class);
        var enc = mock(PasswordEncoder.class);
        var auth = new AuthController(null, repo, enc, null, null, null);
        when(repo.findByPhoneInAndDischargedAtIsNull(PatientPhone.variants("010-1234-5678")))
                .thenReturn(List.of(new Patient(), new Patient()));
        var r = new AuthController.PatientLogin("+82 10 1234 5678", "000000", null);
        var error = assertThrows(ResponseStatusException.class, () -> auth.patientLogin(r));
        assertEquals(401, error.getStatusCode().value());
        verify(repo).findByPhoneInAndDischargedAtIsNull(PatientPhone.variants("010-1234-5678"));
        verifyNoInteractions(enc);
    }
}
