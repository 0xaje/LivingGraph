package dataset

import "testing"

var alice = address("g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5")

func TestImmutableCanonicalRevisions(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(alice))
	Publish(cross(cur), "counts", 0, "004,-2")
	Publish(cross(cur), "counts", 1, "5,6")
	if got := Render("api-v1/counts/1"); got != "livinggraph/version/1\ncounts\t1\t4,-2\n" {
		t.Fatal(got)
	}
	version, count, sum, peak := Resolve(cross(cur), "counts", 0)
	if version != 2 || count != 2 || sum != 11 || peak != 6 {
		t.Fatal("latest dataset statistics did not match")
	}
}

func TestRejectsInvalidSlugs(t *testing.T) {
	for _, id := range []string{"", "-first", "last-", "Ü", "../counts", "contains spaces"} {
		if Slug(id) {
			t.Fatal("accepted invalid slug: " + id)
		}
	}
}

func TestRevisionDocumentationRemainsPinned(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(alice))
	PublishDocumented(cross(cur), "rain", 0, "12,18", "mm", "doi:10.0/rain-v1", "CC0-1.0")
	PublishDocumented(cross(cur), "rain", 1, "1,2", "cm", "doi:10.0/rain-v2", "CC0-1.0")
	if got := Render("api-v1/dataset/rain/metadata/1"); got != "livinggraph/metadata/1\nrain\t1\tmm\tdoi:10.0/rain-v1\tCC0-1.0\n" {
		t.Fatal(got)
	}
	if _, _, _, _, unit := ResolveTyped(cross(cur), "rain", 2); unit != "unit:cm" {
		t.Fatal(unit)
	}
}
