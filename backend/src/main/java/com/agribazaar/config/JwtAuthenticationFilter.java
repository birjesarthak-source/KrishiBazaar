package com.agribazaar.config;

import com.agribazaar.auth.User;
import com.agribazaar.auth.UserRepository;
import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import java.util.Optional;

/**
 * Validates Bearer JWT tokens from Authorization header and sets Spring SecurityContext.
 * Checks Supabase Auth JWTs first (authoritative for email OTP users), then falls back
 * to existing local HS256 JWTs for legacy password-based accounts.
 * User ID and role are always resolved from the database — never trusted from client payload.
 */
@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    public static final String SUPABASE_USER_ATTR = "kb_supabase_user";

    private final JwtUtil jwtUtil;
    private final SupabaseJwtService supabaseJwtService;
    private final UserRepository userRepository;

    public JwtAuthenticationFilter(
            JwtUtil jwtUtil,
            SupabaseJwtService supabaseJwtService,
            UserRepository userRepository
    ) {
        this.jwtUtil = jwtUtil;
        this.supabaseJwtService = supabaseJwtService;
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String authHeader = request.getHeader("Authorization");
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String token = authHeader.substring(7).trim();
            if (!tryAuthenticateWithSupabase(request, token)) {
                tryAuthenticateWithLocalJwt(token);
            }
        }
        filterChain.doFilter(request, response);
    }

    private boolean tryAuthenticateWithSupabase(HttpServletRequest request, String token) {
        var verified = supabaseJwtService.parseAndVerify(token);
        if (verified == null) {
            return false;
        }
        request.setAttribute(SUPABASE_USER_ATTR, verified);

        // Do not grant access to protected APIs for unverified emails
        if (!verified.emailVerified()) {
            SecurityContextHolder.clearContext();
            return true;
        }

        Optional<User> userOpt = userRepository.findBySupabaseUserId(verified.supabaseUserId())
                .or(() -> userRepository.findByEmailIgnoreCase(verified.email()));

        if (userOpt.isPresent()) {
            User user = userOpt.get();
            if (!user.isActive()) {
                SecurityContextHolder.clearContext();
                return true;
            }
            // Enforce DB role — never trust client/metadata role claims
            AuthenticatedUser principal = new AuthenticatedUser(
                    user.getId(),
                    user.getRole().name(),
                    user.getFullName()
            );
            var authority = new SimpleGrantedAuthority("ROLE_" + user.getRole().name());
            var authentication = new UsernamePasswordAuthenticationToken(
                    principal,
                    null,
                    List.of(authority)
            );
            SecurityContextHolder.getContext().setAuthentication(authentication);
        }
        return true;
    }

    private void tryAuthenticateWithLocalJwt(String token) {
        try {
            Claims claims = jwtUtil.parseClaims(token);
            Long userId = Long.parseLong(claims.getSubject());
            Optional<User> userOpt = userRepository.findById(userId);
            if (userOpt.isEmpty() || !userOpt.get().isActive()) {
                SecurityContextHolder.clearContext();
                return;
            }
            User user = userOpt.get();
            AuthenticatedUser principal = new AuthenticatedUser(
                    user.getId(),
                    user.getRole().name(),
                    user.getFullName()
            );
            var authority = new SimpleGrantedAuthority("ROLE_" + user.getRole().name());
            var authentication = new UsernamePasswordAuthenticationToken(
                    principal,
                    null,
                    List.of(authority)
            );
            SecurityContextHolder.getContext().setAuthentication(authentication);
        } catch (Exception ignored) {
            SecurityContextHolder.clearContext();
        }
    }
}
