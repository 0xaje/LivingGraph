// PKGPATH: gno.land/r/livinggraph/compute/filetests/z_unknown_operator
package z_unknown_operator

import (
	"testing"

	"gno.land/r/livinggraph/compute"
	"gno.land/r/livinggraph/dataset"
)

func main(cur realm) {
	testing.SetRealm(testing.NewUserRealm(address("g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5")))
	dataset.Publish(cross(cur), "d", 0, "1,2")
	compute.Publish(cross(cur), "m", "d", 1, "x:missing")
}

// Error:
// unknown operator
