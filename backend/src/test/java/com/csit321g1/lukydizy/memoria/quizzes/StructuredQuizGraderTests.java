package com.csit321g1.lukydizy.memoria.quizzes;
import static org.junit.jupiter.api.Assertions.*;
import java.util.*;
import org.junit.jupiter.api.Test;
import com.csit321g1.lukydizy.memoria.quizzes.QuizDto.QuizQuestion;
import com.csit321g1.lukydizy.memoria.shared.error.InvalidRequestException;
class StructuredQuizGraderTests {
    private QuizQuestion question(String type, String field, Object answer) {
        Map<String,Object> data = new HashMap<>(); data.put("id",type); data.put("type",type); data.put("question","Recall this"); data.put(field,answer); data.put("choices",List.of("A","B","C"));
        return new QuizQuestion("Recall this",null,null,data);
    }
    @Test void gradesAllSevenFormsAndRejectsWrongAnswers() {
        List<QuizQuestion> questions = List.of(question("multiple_choice","answer",1),question("true_false","answer",false),question("multiple_select","answer",List.of(0,2)),question("identification","acceptableAnswers",List.of("Nucleus")),question("fill_in_the_blank","acceptableAnswers",List.of("DNA")),question("short_answer","acceptableAnswers",List.of("Stores DNA")),question("matching","pairs",List.of(Map.of("left","Nucleus","right","DNA"),Map.of("left","Ribosome","right","Protein"))));
        StructuredQuizGrader.validate(questions);
        List<Object> correct = List.of(1,false,List.of(2,0)," nucleus ","dna","stores dna",Map.of("Nucleus","DNA","Ribosome","protein"));
        for(int i=0;i<questions.size();i++) { assertTrue(StructuredQuizGrader.correct(questions.get(i),correct.get(i))); assertFalse(StructuredQuizGrader.correct(questions.get(i),null)); assertFalse(StructuredQuizGrader.correct(questions.get(i),"incorrect")); }
        assertFalse(StructuredQuizGrader.correct(questions.get(2),List.of(0,0,2)));
        assertFalse(StructuredQuizGrader.correct(questions.get(1),"false"));
    }
    @Test void validatesLegacyAndStructuredDefinitions() {
        assertThrows(InvalidRequestException.class,() -> StructuredQuizGrader.validate(List.of(new QuizQuestion("Q",List.of("A","B"),0))));
        assertThrows(InvalidRequestException.class,() -> StructuredQuizGrader.validate(List.of(question("multiple_choice","answer",9))));
        QuizQuestion duplicate = question("true_false","answer",true);
        assertThrows(InvalidRequestException.class,() -> StructuredQuizGrader.validate(List.of(duplicate,duplicate)));
        Map<String,Object> collision = new HashMap<>(duplicate.structured()); collision.put("id","q-0");
        assertThrows(InvalidRequestException.class,() -> StructuredQuizGrader.validate(List.of(new QuizQuestion("Q",List.of("A","B","C","D"),2),new QuizQuestion("Recall this",null,null,collision))));
        assertTrue(StructuredQuizGrader.correct(new QuizQuestion("Q",List.of("A","B","C","D"),2),2));
    }
}
