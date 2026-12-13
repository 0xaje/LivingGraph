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
