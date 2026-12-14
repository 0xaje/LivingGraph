// PKGPATH: gno.land/r/livinggraph/compute/filetests/z_user_operator
package z_user_operator

import (
	"testing"

	"gno.land/r/livinggraph/compute"
)

func main(cur realm) {
	testing.SetRealm(testing.NewUserRealm(address("g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5")))
	compute.RegisterOperator(cross(cur), "sneaky", func(values []int64) int64 { return 0 }, false)
}

// Error:
// an operator requires a registering realm, a valid name and a function
