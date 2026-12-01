package com.example.runlog.config;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;

import org.junit.jupiter.api.Test;

class ClockConfigTest {

	@Test
	void 基準日は日本時間で取る() {
		assertThat(new ClockConfig().clock("").getZone()).isEqualTo(ZoneId.of("Asia/Tokyo"));
	}

	@Test
	void 今日の日付を指定すると日本時間でその日になる() {
		Clock clock = new ClockConfig().clock("2028-09-15");

		assertThat(clock.getZone()).isEqualTo(ZoneId.of("Asia/Tokyo"));
		assertThat(LocalDate.now(clock)).isEqualTo(LocalDate.of(2028, 9, 15));
	}

}
