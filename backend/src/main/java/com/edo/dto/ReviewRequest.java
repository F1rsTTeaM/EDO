package com.edo.dto;

import com.edo.model.ReviewAction;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class ReviewRequest {
    @NotNull
    private ReviewAction action;
    private String comment;
}
