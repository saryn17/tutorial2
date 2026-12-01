package com.example.runlog.config;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * 基準日（今日の日付）を取るための時計。
 * サーバーのタイムゾーン設定に左右されないよう、日本時間に固定する。
 * テストではこの Bean を固定日付の時計に差し替える。
 */
@Configuration(proxyBeanMethods = false)
public class ClockConfig {

	private static final ZoneId JAPAN = ZoneId.of("Asia/Tokyo");

	/**
	 * @param today サンプル用。今日の日付を固定したいときに yyyy-MM-dd で指定する（mock.today）。空なら実際の今日の日付
	 */
	@Bean
	Clock clock(@Value("${mock.today:}") String today) {
		if (today.isBlank()) {
			return Clock.system(JAPAN);
		}
		return Clock.fixed(LocalDate.parse(today).atStartOfDay(JAPAN).toInstant(), JAPAN);
	}

}
