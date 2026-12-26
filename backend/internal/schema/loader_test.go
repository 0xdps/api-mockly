package schema

import (
	"testing"
	"time"
	"unicode/utf8"
)

// Long names used to push about 1 in 200 usernames past the schema's limit.
func TestGeneratedUsernamesFitSchema(t *testing.T) {
	r := NewRegistry()
	if err := r.LoadEmbeddedSchemas(); err != nil {
		t.Fatal(err)
	}
	limit := *r.Schemas["users"].Properties["username"].MaxLength
	for _, locale := range append(SupportedLocales(), "") {
		users, err := r.GenerateDataWith("users", 3000, GenOptions{Locale: locale})
		if err != nil {
			t.Fatal(err)
		}
		for _, user := range users {
			if name := user["username"].(string); len(name) > limit || !utf8.ValidString(name) {
				t.Fatalf("locale %q: invalid username %q (%d bytes)", locale, name, len(name))
			}
		}
	}
}

func TestGeneratedDatesStayOnTheirSideOfNow(t *testing.T) {
	r := NewRegistry()
	s := &Schema{Properties: map[string]PropertySchema{
		"past": {Generator: "past_date"}, "future": {Generator: "future_date"},
	}}
	seen := map[any]bool{}
	for _, record := range r.GenerateFromSchema(s, 100, GenOptions{}) {
		past, err1 := time.Parse(time.RFC3339, record["past"].(string))
		future, err2 := time.Parse(time.RFC3339, record["future"].(string))
		if err1 != nil || err2 != nil || !past.Before(time.Now()) || !future.After(time.Now()) {
			t.Fatalf("bad dates: %v", record)
		}
		seen[record["past"]] = true
	}
	if len(seen) < 95 {
		t.Errorf("only %d distinct dates in 100 records", len(seen))
	}
}
