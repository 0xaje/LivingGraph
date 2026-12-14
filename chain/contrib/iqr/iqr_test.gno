package iqr

import "testing"

func TestSpread(t *testing.T) {
	for _, c := range []struct {
		in   []int64
		want int64
	}{{[]int64{1000, 2000}, 1000}, {[]int64{7000, 1000, 3000, 5000}, 4000}, {[]int64{1000, 2000, 3000, 4000, 100000}, 50500}} {
		if got := Spread(c.in); got != c.want {
			t.Fatalf("Spread(%v) = %d, want %d", c.in, got, c.want)
		}
	}
}
