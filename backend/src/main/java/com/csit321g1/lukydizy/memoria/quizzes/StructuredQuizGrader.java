package com.csit321g1.lukydizy.memoria.quizzes;

import java.util.*;
import com.csit321g1.lukydizy.memoria.quizzes.QuizDto.QuizQuestion;
import com.csit321g1.lukydizy.memoria.shared.error.InvalidRequestException;

/** Validates and grades the seven question forms used by the copied interface. */
public final class StructuredQuizGrader {
    private StructuredQuizGrader() {}
    public static String id(QuizQuestion question, int index) { return question.structured() == null ? "q-" + index : String.valueOf(question.structured().get("id")); }
    private static boolean text(Object value) { return value instanceof String str && !str.isBlank() && str.length() <= 10000; }
    private static boolean index(Object value, int size) { return value instanceof Number number && number.doubleValue() == number.intValue() && number.intValue() >= 0 && number.intValue() < size; }
    public static void validate(List<QuizQuestion> questions) {
        Set<String> ids = new HashSet<>();
        for (int i = 0; i < questions.size(); i++) {
            QuizQuestion question = questions.get(i);
            Map<String,Object> q = question.structured();
            if (!ids.add(id(question,i))) throw new InvalidRequestException("Question IDs must be unique.");
            if (q == null) {
                if (question.choices() == null || question.choices().size() != 4 || question.choices().stream().anyMatch(choice -> !text(choice) || choice.length() > 300) || !index(question.correctIndex(),4)) throw new InvalidRequestException("Each question needs exactly 4 choices and a valid correct choice.");
                continue;
            }
            if (!text(q.get("id")) || !Objects.equals(q.get("question"),question.text())) throw new InvalidRequestException("Question IDs must be unique and question text must match.");
            String type = String.valueOf(q.get("type"));
            boolean valid = switch(type) {
                case "multiple_choice", "multiple_select" -> {
                    Object rawChoices = q.get("choices");
                    if (!(rawChoices instanceof List<?> choices) || choices.size() < 2 || choices.size() > 30 || choices.stream().anyMatch(choice -> !text(choice))) yield false;
                    if (type.equals("multiple_choice")) yield index(q.get("answer"),choices.size());
                    yield q.get("answer") instanceof List<?> answer && !answer.isEmpty() && new HashSet<>(answer).size() == answer.size() && answer.stream().allMatch(value -> index(value,choices.size()));
                }
                case "true_false" -> q.get("answer") instanceof Boolean;
                case "identification", "fill_in_the_blank", "short_answer" -> q.get("acceptableAnswers") instanceof List<?> answer && !answer.isEmpty() && answer.size() <= 100 && answer.stream().allMatch(StructuredQuizGrader::text);
                case "matching" -> q.get("pairs") instanceof List<?> pairs && pairs.size() >= 2 && pairs.size() <= 30 && pairs.stream().allMatch(pair -> pair instanceof Map<?,?> map && text(map.get("left")) && text(map.get("right")));
                default -> false;
            };
            if (!valid) throw new InvalidRequestException("Invalid " + type + " question.");
        }
    }
    private static String normalized(Object value) { return value instanceof String string ? string.trim().toLowerCase(Locale.ROOT) : ""; }
    public static boolean correct(QuizQuestion question, Object given) {
        if (given == null) return false;
        Map<String,Object> q = question.structured();
        if (q == null) return given instanceof Number value && value.intValue() == question.correctIndex() && value.doubleValue() == value.intValue();
        return switch(String.valueOf(q.get("type"))) {
            case "multiple_choice" -> given instanceof Number value && q.get("answer") instanceof Number expected && value.doubleValue() == expected.doubleValue();
            case "true_false" -> given instanceof Boolean && given.equals(q.get("answer"));
            case "multiple_select" -> given instanceof List<?> values && values.size() == new HashSet<>(values).size() && new HashSet<>(values).equals(new HashSet<>((List<?>)q.get("answer")));
            case "identification", "fill_in_the_blank", "short_answer" -> given instanceof String && ((List<?>)q.get("acceptableAnswers")).stream().anyMatch(answer -> normalized(answer).equals(normalized(given)));
            case "matching" -> given instanceof Map<?,?> values && ((List<?>)q.get("pairs")).stream().allMatch(pair -> { Map<?,?> map = (Map<?,?>)pair; return normalized(values.get(map.get("left"))).equals(normalized(map.get("right"))); });
            default -> false;
        };
    }
}
