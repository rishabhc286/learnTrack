package com.learntrack.common;

public final class Text {
    private Text() {}

    /** Trimmed, with blank treated as absent. */
    public static String clean(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
