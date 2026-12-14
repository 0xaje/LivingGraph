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

func TestDecimalRevisionsAreCanonicalAndTyped(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(alice))
	PublishDocumented(cross(cur), "cpi", 0, "24.50,+036,-0.125,-0,0.0", "%", "https://example.org/cpi", "CC-BY-4.0")
	if got := Render("api-v2/dataset/cpi/revision/1"); got != "livinggraph/version/2\ncpi\t1\tdecimal-series/2\t24.5,36,-0.125,0,0\n" {
		t.Fatal(got)
	}
	version, values, unit, schema := Series(cross(cur), "cpi", 0)
	if version != 1 || len(values) != 5 || values[0] != 24500 || values[2] != -125 || unit != "unit:%" || schema != DecimalSchema {
		t.Fatal("decimal series did not resolve in milli-units")
	}
	defer func() {
		if recover() == nil {
			t.Fatal("Resolve truncated a decimal revision")
		}
	}()
	integerLookup("cpi", 1)
}

func TestIntegerRevisionsKeepTheirSchema(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(alice))
	Publish(cross(cur), "whole", 0, "3,4")
	if got := Render("api-v2/dataset/whole/revision/0"); got != "livinggraph/version/2\nwhole\t1\tinteger-series/1\t3,4\n" {
		t.Fatal(got)
	}
	if _, values, _, schema := Series(cross(cur), "whole", 1); values[1] != 4000 || schema != Schema {
		t.Fatal("integer series changed meaning")
	}
}

func TestSeriesBounds(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(alice))
	long := "1000000"
	for i := 1; i < 120; i++ {
		long += ",-1000000.125"[:9]
	}
	if Publish(cross(cur), "long", 0, long) != 1 || len(long) > maxSeries*13 {
		t.Fatal("120 extreme observations were refused")
	}
	for _, values := range []string{long + ",1", "1.0001", "1000000.001", "-1000001", "1.", ".5", "1e3", "", "1,,2", "0x10"} {
		func() {
			defer func() {
				if recover() == nil {
					t.Fatal("accepted invalid series: " + values)
				}
			}()
			parse(values)
		}()
	}
}
