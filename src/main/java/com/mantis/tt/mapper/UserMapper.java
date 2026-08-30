package com.mantis.tt.mapper;

import com.mantis.tt.User;
import com.mantis.tt.dto.UserDTO;
import org.springframework.stereotype.Component;

@Component
public class UserMapper {

    /**
     * Convertir User Entity en UserDTO
     */
    public UserDTO toDTO(User user) {
        if (user == null) {
            return null;
        }

        return UserDTO.builder()
                .id(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .status(user.getStatus())
                .build();
    }

    /**
     * Convertir UserDTO en User Entity
     */
    public User toEntity(UserDTO dto) {
        if (dto == null) {
            return null;
        }

        return User.builder()
                .id(dto.getId())
                .username(dto.getUsername())
                .email(dto.getEmail())
                .firstName(dto.getFirstName())
                .lastName(dto.getLastName())
                .status(dto.getStatus())
                .build();
    }
}