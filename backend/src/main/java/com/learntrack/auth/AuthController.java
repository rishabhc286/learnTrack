package com.learntrack.auth;

import com.learntrack.common.ApiException;
import com.learntrack.user.User;
import com.learntrack.user.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
    public record RegisterRequest(
            @NotBlank(message = "Enter your name") @Size(max = 100) String name,
            @NotBlank(message = "Enter your email") @Email(message = "That email doesn't look right") @Size(max = 255) String email,
            @NotBlank(message = "Choose a password") @Size(min = 8, max = 72, message = "Use 8 to 72 characters") String password) {}

    public record LoginRequest(
            @NotBlank(message = "Enter your email") String email,
            @NotBlank(message = "Enter your password") String password) {}

    public record AuthResponse(String token, Long id, String name, String email, String targetCareerRole) {}

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;

    public AuthController(UserRepository users, PasswordEncoder encoder, JwtService jwt) {
        this.users = users;
        this.encoder = encoder;
        this.jwt = jwt;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    AuthResponse register(@Valid @RequestBody RegisterRequest req) {
        String email = normalise(req.email());
        if (users.existsByEmail(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "An account with this email already exists");
        }
        String hash;
        try {
            hash = encoder.encode(req.password());
        } catch (IllegalArgumentException e) { // bcrypt's limit is 72 bytes, not 72 characters
            throw ApiException.badRequest("That password is too long");
        }
        return respond(users.save(new User(req.name().trim(), email, hash)));
    }

    @PostMapping("/login")
    AuthResponse login(@Valid @RequestBody LoginRequest req) {
        return users.findByEmail(normalise(req.email()))
                .filter(u -> encoder.matches(req.password(), u.getPasswordHash()))
                .map(this::respond)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Email or password is incorrect"));
    }

    private AuthResponse respond(User u) {
        return new AuthResponse(jwt.issue(u.getId()), u.getId(), u.getName(), u.getEmail(), u.getTargetCareerRole());
    }

    private static String normalise(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
