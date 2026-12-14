package iqr

import (
	"testing"

	"gno.land/r/livinggraph/compute"
	"gno.land/r/livinggraph/dataset"
)

func TestUsedByAComputeMethod(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(address("g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5")))
	dataset.Publish(cross(cur), "readings", 0, "1,3,5,7")
	compute.Publish(cross(cur), "robust-spread", "readings", 1, "x:iqr")
	if got := compute.Preview(cross(cur), "robust-spread"); got != 4000 {
		t.Fatalf("x:iqr = %d", got)
	}
	if got := compute.Render(cross(cur), "api-v2/operators/0"); got != "livinggraph/compute-operators/1\t1\niqr\tgno.land/r/livinggraph/contrib/iqr\tfalse\n" {
		t.Fatal(got)
	}
}
