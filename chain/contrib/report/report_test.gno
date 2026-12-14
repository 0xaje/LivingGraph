package report

import (
	"strings"
	"testing"

	"gno.land/r/livinggraph/compute"
	"gno.land/r/livinggraph/dataset"
)

var steward = address("g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5")

func TestCitationNoticesACorrection(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(steward))
	dataset.PublishDocumented(cross(cur), "payrolls", 0, "120.5,130", "thousand", "https://example.org/v1", "public-domain")
	compute.Publish(cross(cur), "payrolls-mean", "payrolls", 1, "mean")
	owner = steward
	run := Cite(cross(cur), "payrolls-mean", "Average monthly gain, first print")
	page := Render(cross(cur), "")
	if !strings.Contains(page, "**125.250 thousand**") || !strings.Contains(page, "match") || !strings.Contains(page, "No newer revision") {
		t.Fatal(page)
	}
	dataset.PublishDocumented(cross(cur), "payrolls", 1, "100.5,130", "thousand", "https://example.org/v2", "public-domain")
	page = Render(cross(cur), "")
	if !strings.Contains(page, "corrected after this was cited") || !strings.Contains(page, "115.250 thousand (-10.000)") {
		t.Fatal(page)
	}
	if value, matches := compute.Reproduce(cross(cur), run); value != 125250 || !matches {
		t.Fatal("the cited run stopped reproducing")
	}
}

func TestFormat(t *testing.T) {
	for in, want := range map[int64]string{0: "0.000", 5: "0.005", -1500: "-1.500", 1234500: "1234.500"} {
		if got := Format(in); got != want {
			t.Fatalf("Format(%d) = %s", in, got)
		}
	}
}
