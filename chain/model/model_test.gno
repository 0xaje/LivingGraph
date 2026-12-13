package model

import (
	"strings"
	"testing"

	"gno.land/r/livinggraph/dataset"
)

var alice = address("g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5")
var bob = address("g1manfred47kzduec920z88wfr64ylksmdcedlf5")

func TestIndependentOwnershipAndHistoricalReplay(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(alice))
	dataset.Publish(cross(cur), "readings", 0, "12,18,30")

	testing.SetRealm(testing.NewUserRealm(bob))
	Create(cross(cur), "baseline", "readings", "mean")
	first := Record(cross(cur), "baseline", 0)
	if got := dataset.Render("api-v1/readings/1"); !strings.Contains(got, "12,18,30") {
		t.Fatal(got)
	}

	testing.SetRealm(testing.NewUserRealm(alice))
	dataset.Publish(cross(cur), "readings", 1, "24,36,48")
	Fork(cross(cur), "alternative", "baseline", "peak")
	version, latest := Preview(cross(cur), "baseline", 0)
	pinned, original := Preview(cross(cur), "baseline", 1)
	_, alternative := Preview(cross(cur), "alternative", 2)
	replayed, matches := Reproduce(cross(cur), first)
	if version != 2 || latest != 36000 || pinned != 1 || original != 20000 ||
		replayed != 20000 || !matches || alternative != 48000 {
		t.Fatal("latest, pinned, replay, or fork output did not match")
	}
	lineage := Render("api-v1/models/0")
	if !strings.Contains(lineage, "baseline\t"+bob.String()+"\treadings\tmean\t") ||
		!strings.Contains(lineage, "alternative\t"+alice.String()+"\treadings\tpeak\tbaseline") {
		t.Fatal(lineage)
	}
}

func TestNegativeMeanAndPeak(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(alice))
	dataset.Publish(cross(cur), "subzero", 0, "-2,-1,-2")
	Create(cross(cur), "subzero-mean", "subzero", "mean")
	Fork(cross(cur), "subzero-peak", "subzero-mean", "peak")
	_, mean := Preview(cross(cur), "subzero-mean", 1)
	_, peak := Preview(cross(cur), "subzero-peak", 1)
	if mean != -1666 || peak != -1000 {
		t.Fatal("expected signed arithmetic with truncation toward zero")
	}
}
