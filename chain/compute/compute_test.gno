package compute

import (
	"testing"

	"gno.land/r/livinggraph/dataset"
)

var alice = address("g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5")
var bob = address("g1manfred47kzduec920z88wfr64ylksmdcedlf5")

func TestCompositionAndPinnedInputs(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(alice))
	dataset.Publish(cross(cur), "weather-data", 0, "12,18,30")
	Publish(cross(cur), "daily-average", "weather-data", 1, "mean")
	dataset.Publish(cross(cur), "weather-data", 1, "24,36,48")
	testing.SetRealm(testing.NewUserRealm(bob))
	Publish(cross(cur), "change-in-average", "weather-data", 2, "mean,@daily-average,-")
	run := Record(cross(cur), "change-in-average")
	if value, matches := Reproduce(cross(cur), run); value != 16000 || !matches {
		t.Fatal("composed result did not reproduce")
	}
	Fork(cross(cur), "peak-change", "change-in-average", "peak,@daily-average,-")
	item := method("peak-change")
	if item.Owner != bob || item.Parent != "change-in-average" || item.Version != 2 || item.Depth != 2 || item.Steps != 4 ||
		Preview(cross(cur), "peak-change") != 28000 {
		t.Fatal("fork lost the pinned version or lineage")
	}
}

func TestEvaluatesAtMaximumDependencyDepth(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(alice))
	dataset.Publish(cross(cur), "depth-data", 0, "1")
	Publish(cross(cur), "one", "depth-data", 1, "mean")
	Publish(cross(cur), "two", "depth-data", 1, "@one")
	Publish(cross(cur), "three", "depth-data", 1, "@two")
	Publish(cross(cur), "four", "depth-data", 1, "@three")
	if item := method("four"); item.Depth != maxDepth || Preview(cross(cur), "four") != 1000 {
		t.Fatal("the maximum supported depth did not evaluate")
	}
}
