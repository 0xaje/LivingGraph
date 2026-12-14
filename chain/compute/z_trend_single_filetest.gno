// PKGPATH: gno.land/r/livinggraph/compute/filetests/z_trend_single
package z_trend_single

import (
	"testing"

	"gno.land/r/livinggraph/compute"
	"gno.land/r/livinggraph/dataset"
)

func main(cur realm) {
	testing.SetRealm(testing.NewUserRealm(address("g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5")))
	dataset.Publish(cross(cur), "one", 0, "7.5")
	compute.Publish(cross(cur), "slope", "one", 1, "trend")
}

// Error:
// trend needs at least two observations
