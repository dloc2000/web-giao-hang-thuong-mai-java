package com.giaohang.modules.product.service;

import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Pattern;

public final class SlugUtils {

    private static final Pattern DIACRITICS = Pattern.compile("\\p{InCombiningDiacriticalMarks}+");
    private static final Pattern NON_ALPHANUMERIC = Pattern.compile("[^a-z0-9]+");

    private SlugUtils() {
    }

    public static String toSlug(String raw, String fallbackName) {
        String source = (raw != null && !raw.isBlank()) ? raw : fallbackName;
        if (source == null) {
            return "";
        }
        String replaced = source.trim()
                .replace('đ', 'd')
                .replace('Đ', 'D');
        String normalized = Normalizer.normalize(replaced, Normalizer.Form.NFD);
        String withoutDiacritics = DIACRITICS.matcher(normalized).replaceAll("");
        String slug = NON_ALPHANUMERIC.matcher(withoutDiacritics.toLowerCase(Locale.ROOT))
                .replaceAll("-")
                .replaceAll("^-+|-+$", "");
        return slug.isEmpty() ? "item-" + System.currentTimeMillis() : slug;
    }
}
