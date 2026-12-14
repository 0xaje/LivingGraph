// PKGPATH: gno.land/r/livinggraph/compute/filetests/z_duplicate_operator
package z_duplicate_operator

import (
	"testing"

	"gno.land/r/livinggraph/compute"
)

func zero(values []int64) int64 { return 0 }

func main(cur realm) {
	testing.SetRealm(testing.NewCodeRealm("gno.land/r/contrib/first"))
	compute.RegisterOperator(cross(cur), "taken", zero, false)
	testing.SetRealm(testing.NewCodeRealm("gno.land/r/contrib/second"))
	compute.RegisterOperator(cross(cur), "taken", zero, true)
}

// Error:
// operator name already registered
