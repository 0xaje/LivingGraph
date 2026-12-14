package model

import (
	"strconv"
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
	lineage := Render(cur, "api-v1/models/0")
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

func TestOlderRunRemainsAddressable(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(alice))
	dataset.Publish(cross(cur), "history", 0, "3,9")
	Create(cross(cur), "history-mean", "history", "mean")
	firstID := Record(cross(cur), "history-mean", 0)
	first := strconv.Itoa(firstID)
	for i := 0; i < 20; i++ {
		Record(cross(cur), "history-mean", 0)
	}
	page := Render(cur, "api-v1/runs/0")
	if strings.Contains(page, "\n"+first+"\t") {
		t.Fatal("the old run should fall outside the newest twenty")
	}
	ceiling := strconv.Itoa(firstID + 20)
	anchored := Render(cur, "api-v2/runs/0/"+ceiling)
	Record(cross(cur), "history-mean", 0)
	if got := Render(cur, "api-v2/runs/0/"+ceiling); got != anchored {
		t.Fatal("an appended run changed the first page")
	}
	continuation := Render(cur, "api-v2/runs/20/"+ceiling)
	if !strings.Contains(continuation, "\n"+first+"\thistory-mean\t1\t6000\t") {
		t.Fatal(continuation)
	}
	execution := Render(cur, "api-v1/run/"+first+"/detail")
	if !strings.Contains(execution, "\n"+first+"\thistory-mean\t1\t6000\t") {
		t.Fatal(execution)
	}
	replayed := Render(cur, "api-v1/run/"+first+"/replay")
	if replayed != "livinggraph/replay/1\n"+first+"\t1\t6000\ttrue\n" {
		t.Fatal(replayed)
	}
}

func TestDriftReportsTheLatestRevision(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(alice))
	dataset.Publish(cross(cur), "drift-data", 0, "10,20")
	Create(cross(cur), "drift-mean", "drift-data", "mean")
	run := Record(cross(cur), "drift-mean", 0)
	dataset.Publish(cross(cur), "drift-data", 1, "10,40")
	want := "livinggraph/drift/1\n" + strconv.Itoa(run) + "\t1\t15000\t2\t25000\n"
	if got := Render(cross(cur), "api-v1/run/"+strconv.Itoa(run)+"/drift"); got != want {
		t.Fatal(got)
	}
}
