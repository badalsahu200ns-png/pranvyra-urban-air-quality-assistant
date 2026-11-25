import sys
import os
import unittest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.services.cpcb_aqi import (
    calculate_sub_index,
    compute_indian_naqi,
    get_aqi_category,
    BREAKPOINTS,
)


class TestCpcbAqiCalculations(unittest.TestCase):
    """
    Exhaustive regression and validation test suite for CPCB NAQI calculation engine.
    Validates official CPCB reference examples, continuous decimal handling,
    monotonicity across adjacent boundaries, and strict capping at 500.
    """

    def test_official_cpcb_reference_examples(self):
        """
        Validates the exact reference examples published in CPCB's official
        'About National Air Quality Index' document:
        - PM2.5 = 31 µg/m³ -> sub-index exactly 51
        - PM2.5 = 45 µg/m³ -> sub-index exactly 75
        - PM2.5 = 60 µg/m³ -> sub-index exactly 100
        - PM10 = 51 µg/m³ -> sub-index exactly 51
        - PM10 = 75 µg/m³ -> sub-index exactly 75
        - PM10 = 100 µg/m³ -> sub-index exactly 100
        """
        # PM2.5 published CPCB reference benchmarks
        self.assertEqual(calculate_sub_index("pm25", 31.0), 51)
        self.assertEqual(calculate_sub_index("pm25", 45.0), 75)
        self.assertEqual(calculate_sub_index("pm25", 60.0), 100)

        # PM10 published CPCB reference benchmarks
        self.assertEqual(calculate_sub_index("pm10", 51.0), 51)
        self.assertEqual(calculate_sub_index("pm10", 75.0), 75)
        self.assertEqual(calculate_sub_index("pm10", 100.0), 100)

    def test_user_requested_exact_breakpoint_regression_cases(self):
        """
        Validates the complete set of required regression tests:
        - PM2.5 = 30.0, 30.05, 31.0, 45.0, 60.0, 60.05
        - PM10 = 50.0, 50.05, 51.0, 75.0, 100.0, 100.05
        """
        # PM2.5 sequence
        self.assertEqual(calculate_sub_index("pm25", 30.0), 50)
        self.assertEqual(calculate_sub_index("pm25", 30.05), 50)
        self.assertEqual(calculate_sub_index("pm25", 31.0), 51)
        self.assertEqual(calculate_sub_index("pm25", 45.0), 75)
        self.assertEqual(calculate_sub_index("pm25", 60.0), 100)
        self.assertEqual(calculate_sub_index("pm25", 60.05), 100)

        # PM10 sequence
        self.assertEqual(calculate_sub_index("pm10", 50.0), 50)
        self.assertEqual(calculate_sub_index("pm10", 50.05), 50)
        self.assertEqual(calculate_sub_index("pm10", 51.0), 51)
        self.assertEqual(calculate_sub_index("pm10", 75.0), 75)
        self.assertEqual(calculate_sub_index("pm10", 100.0), 100)
        self.assertEqual(calculate_sub_index("pm10", 100.05), 100)

    def test_adjacent_boundaries_all_six_pollutants(self):
        """
        Tests values immediately below (B - eps), exactly at (B), and immediately above (B + eps)
        every adjacent breakpoint boundary for all six criteria pollutants.
        Verifies that no continuous float produces None and that sub-indices monotonically increase.
        """
        eps = 0.05
        for pol, ranges in BREAKPOINTS.items():
            for idx in range(len(ranges) - 1):
                b_boundary = ranges[idx][1]  # Upper boundary of bracket idx
                next_b_low = ranges[idx + 1][0]  # Lower boundary of next bracket
                expected_upper_si = ranges[idx][3]
                expected_next_lower_si = ranges[idx + 1][2]

                # Below bracket upper boundary
                val_below = round(b_boundary - eps, 3)
                si_below = calculate_sub_index(pol, val_below)
                self.assertIsNotNone(si_below, f"{pol} at {val_below} returned None")
                self.assertLessEqual(
                    si_below,
                    expected_upper_si,
                    f"{pol} below boundary {b_boundary}: expected <= {expected_upper_si}, got {si_below}",
                )

                # Exactly at bracket upper boundary
                si_at = calculate_sub_index(pol, b_boundary)
                self.assertIsNotNone(si_at, f"{pol} at boundary {b_boundary} returned None")
                self.assertEqual(
                    si_at,
                    expected_upper_si,
                    f"{pol} at boundary {b_boundary}: expected exact upper index {expected_upper_si}, got {si_at}",
                )

                # Immediately above bracket upper boundary (in continuous transition bridge)
                val_above = round(b_boundary + eps, 3)
                si_above = calculate_sub_index(pol, val_above)
                self.assertIsNotNone(si_above, f"{pol} at {val_above} returned None")
                self.assertGreaterEqual(
                    si_above,
                    expected_upper_si,
                    f"{pol} above boundary {b_boundary}: expected >= {expected_upper_si}, got {si_above}",
                )

                # Exactly at next bracket lower boundary
                si_next = calculate_sub_index(pol, next_b_low)
                self.assertIsNotNone(si_next, f"{pol} at next boundary {next_b_low} returned None")
                self.assertEqual(
                    si_next,
                    expected_next_lower_si,
                    f"{pol} at next lower boundary {next_b_low}: expected {expected_next_lower_si}, got {si_next}",
                )

                # Monotonicity checks
                self.assertLessEqual(si_below, si_at)
                self.assertLessEqual(si_at, si_above)
                self.assertLessEqual(si_above, si_next)

    def test_strict_500_ceiling_beyond_severe_breakpoint(self):
        """
        Validates that sub-indices never exceed 500 under any concentration,
        and that concentrations beyond the maximum severe breakpoint remain capped at 500.
        """
        severe_test_concentrations = {
            "pm25": [500.0, 600.0, 750.0, 1000.0, 5000.0],
            "pm10": [600.0, 750.0, 1000.0, 2000.0],
            "no2": [600.0, 800.0, 1500.0],
            "so2": [2000.0, 2500.0, 5000.0],
            "co": [50.0, 75.0, 150.0],
            "o3": [1000.0, 1200.0, 2500.0],
        }

        for pol, concs in severe_test_concentrations.items():
            for conc in concs:
                si = calculate_sub_index(pol, conc)
                self.assertIsNotNone(si, f"{pol} at extreme conc {conc} returned None")
                self.assertEqual(
                    si,
                    500,
                    f"{pol} at extreme conc {conc} must equal 500 (capped), got {si}",
                )
                self.assertLessEqual(si, 500, f"Sub-index for {pol} at {conc} exceeded 500: {si}")

    def test_mixed_pollutant_readings_with_boundary_values(self):
        """
        Validates complete Indian NAQI computation with mixed pollutant concentrations,
        where several pollutants fall on non-integer boundary values.
        """
        pollutants = {
            "pm25": 30.05,  # Sub-index 50 (Good)
            "pm10": 51.0,   # Sub-index 51 (Satisfactory)
            "no2": 45.0,    # Sub-index 56 (Satisfactory)
            "so2": 15.0,    # Sub-index 19 (Good)
            "co": 1.05,     # Sub-index 51 (Satisfactory)
            "o3": 35.0,     # Sub-index 35 (Good)
        }
        res = compute_indian_naqi(pollutants)

        self.assertTrue(res["is_valid"])
        self.assertIsNotNone(res["aqi"])
        self.assertEqual(res["sub_indices"]["pm25"], 50)
        self.assertEqual(res["sub_indices"]["pm10"], 51)
        self.assertEqual(res["sub_indices"]["no2"], 56)
        self.assertEqual(res["sub_indices"]["so2"], 19)
        self.assertEqual(res["sub_indices"]["co"], 51)
        self.assertEqual(res["sub_indices"]["o3"], 35)

        # NO2 sub-index 56 is the maximum
        self.assertEqual(res["aqi"], 56)
        self.assertEqual(res["dominant_pollutant"], "NO2")
        self.assertEqual(res["category"], "Satisfactory")

    def test_dominant_pollutant_selection_recovered_subindex(self):
        """
        Validates dominant pollutant selection when a previously missing sub-index
        (e.g., PM2.5 = 30.05) is now correctly evaluated instead of returning None.
        PM2.5 = 30.05 evaluates to 50, which exceeds NO2 = 20.0 (sub-index 25),
        so PM2.5 is correctly dominant.
        """
        pollutants = {
            "pm25": 30.05,  # Sub-index 50
            "no2": 20.0,    # Sub-index 25
        }
        res = compute_indian_naqi(pollutants)

        self.assertTrue(res["is_valid"])
        self.assertEqual(res["sub_indices"]["pm25"], 50)
        self.assertEqual(res["sub_indices"]["no2"], 25)
        self.assertEqual(res["aqi"], 50)
        self.assertEqual(res["dominant_pollutant"], "PM25")
        self.assertEqual(res["category"], "Good")

    def test_minimum_pollutant_validation_preservation(self):
        """
        Verifies that the existing minimum-pollutant validation rule is preserved:
        When no valid pollutants are present, compute_indian_naqi returns
        is_valid: False and aqi: None with 'Data Unavailable'.
        """
        res_empty = compute_indian_naqi({})
        self.assertFalse(res_empty["is_valid"])
        self.assertIsNone(res_empty["aqi"])
        self.assertEqual(res_empty["category"], "Data Unavailable")

        res_all_none = compute_indian_naqi({"pm25": None, "pm10": None, "no2": None})
        self.assertFalse(res_all_none["is_valid"])
        self.assertIsNone(res_all_none["aqi"])
        self.assertEqual(res_all_none["category"], "Data Unavailable")

        # Particulates present -> Valid
        res_pm25 = compute_indian_naqi({"pm25": 45.0})
        self.assertTrue(res_pm25["is_valid"])
        self.assertEqual(res_pm25["aqi"], 75)
        self.assertEqual(res_pm25["dominant_pollutant"], "PM25")

    def test_edge_cases_and_out_of_bounds(self):
        """
        Verifies handling of:
        - None input
        - Negative input
        - Zero input
        - Unknown pollutant key
        """
        self.assertIsNone(calculate_sub_index("pm25", None))
        self.assertIsNone(calculate_sub_index("pm25", -5.0))
        self.assertIsNone(calculate_sub_index("unknown_pollutant", 45.0))

        # Zero concentration is valid and yields 0
        self.assertEqual(calculate_sub_index("pm25", 0.0), 0)
        self.assertEqual(calculate_sub_index("pm10", 0.0), 0)

    def test_non_finite_inputs_and_valid_values(self):
        """
        Regression tests for non-finite input validation:
        1. PM2.5 with NaN returns None.
        2. PM2.5 with positive infinity returns None.
        3. PM2.5 with negative infinity returns None.
        4. Valid PM2.5 zero still returns 0.
        5. Valid PM2.5 45.0 still returns 75.
        6. PM2.5 5000.0 still returns 500.
        """
        self.assertIsNone(calculate_sub_index("pm25", float("nan")))
        self.assertIsNone(calculate_sub_index("pm25", float("inf")))
        self.assertIsNone(calculate_sub_index("pm25", float("-inf")))
        self.assertEqual(calculate_sub_index("pm25", 0.0), 0)
        self.assertEqual(calculate_sub_index("pm25", 45.0), 75)
        self.assertEqual(calculate_sub_index("pm25", 5000.0), 500)


if __name__ == "__main__":
    unittest.main()
