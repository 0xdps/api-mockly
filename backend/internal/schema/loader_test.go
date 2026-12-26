package schema

import (
	"testing"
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
		users, err := r.GenerateDataWithLocale("users", 3000, locale)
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
