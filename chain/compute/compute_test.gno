package compute

import (
	"strconv"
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

func TestSeriesInstructionsOnDecimals(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(alice))
	dataset.PublishDocumented(cross(cur), "flow", 0, "1.5,2.5,4", "m3", "https://example.org/flow", "CC0-1.0")
	for _, c := range []struct {
		program string
		want    int64
	}{{"median", 2500}, {"low", 1500}, {"first", 1500}, {"last", 4000}, {"trend", 1250}, {"mean", 2666}, {"last,first,-", 2500}, {"peak,low,/", 2666}} {
		id := "flow-" + strconv.Itoa(int(c.want)) + "-" + strconv.Itoa(len(c.program))
		Publish(cross(cur), id, "flow", 1, c.program)
		if got := Preview(cross(cur), id); got != c.want {
			t.Fatalf("%s = %d, want %d", c.program, got, c.want)
		}
	}
	if item := method("flow-2500-6"); item.Protocol != protocolV2 || item.Schema != "decimal-series/2" || item.Unit != "unit:m3" {
		t.Fatal("series method lost its protocol, schema or unit")
	}
}

func TestVersionOneMethodsKeepTheirProtocol(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(alice))
	dataset.Publish(cross(cur), "plain", 0, "2,4")
	Publish(cross(cur), "plain-mean", "plain", 1, "mean,n:2,*")
	if item := method("plain-mean"); item.Protocol != protocolV1 || item.Schema != "integer-series/1" || Preview(cross(cur), "plain-mean") != 6000 {
		t.Fatal("a bounded-stack/1 method changed protocol or value")
	}
	Publish(cross(cur), "plain-composed", "plain", 1, "@plain-mean,median,-")
	if method("plain-composed").Protocol != protocolV2 {
		t.Fatal("a method using series instructions kept bounded-stack/1")
	}
}

func TestDriftShowsTheLatestRevisionWithoutRecording(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(alice))
	dataset.Publish(cross(cur), "jobs", 0, "100,200")
	Publish(cross(cur), "jobs-mean", "jobs", 1, "mean")
	Publish(cross(cur), "jobs-twice", "jobs", 1, "@jobs-mean,n:2,*")
	run := Record(cross(cur), "jobs-twice")
	dataset.Publish(cross(cur), "jobs", 1, "100,260")
	before := len(runs)
	if Preview(cross(cur), "jobs-twice") != 300000 || Drift(cross(cur), "jobs-twice") != 360000 || len(runs) != before {
		t.Fatal("drift did not follow the latest revision through composition, or it recorded")
	}
	if value, matches := Reproduce(cross(cur), run); value != 300000 || !matches {
		t.Fatal("the pinned run stopped reproducing after a correction")
	}
	if got := Render(cross(cur), "api-v2/drift/jobs-twice"); got != "livinggraph/compute-drift/1\njobs-twice\t1\t300000\t2\t360000\n" {
		t.Fatal(got)
	}
}

func TestRealmOperatorsAndRealmRunners(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(alice))
	dataset.Publish(cross(cur), "spread-data", 0, "3,9,6")
	testing.SetRealm(testing.NewCodeRealm("gno.land/r/contrib/spread"))
	RegisterOperator(cross(cur), "spread", func(values []int64) int64 {
		low, high := values[0], values[0]
		for _, v := range values {
			if v < low {
				low = v
			}
			if v > high {
				high = v
			}
		}
		return high - low
	}, false)
	testing.SetRealm(testing.NewUserRealm(bob))
	Publish(cross(cur), "spread-of-data", "spread-data", 1, "x:spread,n:2,/")
	if Preview(cross(cur), "spread-of-data") != 3000 || method("spread-of-data").Protocol != protocolV2 {
		t.Fatal("the contributed operator did not evaluate")
	}
	testing.SetRealm(testing.NewCodeRealm("gno.land/r/contrib/report"))
	run := Record(cross(cur), "spread-of-data")
	if runs[run-1].Realm != "gno.land/r/contrib/report" {
		t.Fatal("a realm runner lost its package path")
	}
	if got := Render(cross(cur), "api-v2/operators/0"); got != "livinggraph/compute-operators/1\t1\nspread\tgno.land/r/contrib/spread\tfalse\n" {
		t.Fatal(got)
	}
}
