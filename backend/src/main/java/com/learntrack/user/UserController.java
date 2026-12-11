package com.learntrack.user;

import com.learntrack.auth.AuthUser;
import com.learntrack.common.ApiException;
import com.learntrack.common.Text;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/users/me")
public class UserController {
    public record UserResponse(Long id, String name, String email, String targetCareerRole) {
        static UserResponse of(User u) {
            return new UserResponse(u.getId(), u.getName(), u.getEmail(), u.getTargetCareerRole());
        }
    }

    public record ProfileRequest(
            @NotBlank(message = "Enter your name") @Size(max = 100) String name,
            @Size(max = 100) String targetCareerRole) {}

    public record PasswordRequest(
            @NotBlank(message = "Enter your current password") String currentPassword,
            @NotBlank(message = "Choose a new password") @Size(min = 8, max = 72, message = "Use 8 to 72 characters") String newPassword) {}

    private final UserRepository users;
    private final PasswordEncoder encoder;

    public UserController(UserRepository users, PasswordEncoder encoder) {
        this.users = users;
        this.encoder = encoder;
    }

    @GetMapping
    UserResponse me(@AuthenticationPrincipal AuthUser me) {
        return UserResponse.of(load(me));
    }

    @PutMapping
    UserResponse update(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody ProfileRequest req) {
        User user = load(me);
        user.setName(req.name().trim());
        user.setTargetCareerRole(Text.clean(req.targetCareerRole()));
        return UserResponse.of(users.save(user));
    }

    @PutMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void changePassword(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody PasswordRequest req) {
        User user = load(me);
        if (!encoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw ApiException.badRequest("Your current password is not right");
        }
        user.setPasswordHash(encoder.encode(req.newPassword()));
        users.save(user);
    }

    private User load(AuthUser me) {
        return users.findById(me.id()).orElseThrow(() -> ApiException.notFound("User"));
    }
}
