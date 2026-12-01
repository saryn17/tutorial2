package com.example.runlog.dao;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import com.example.runlog.entity.MonthlyDistance;
import com.example.runlog.entity.YearlyDistance;

@SpringBootTest(properties = "spring.sql.init.data-locations=classpath:test-data.sql")
class DistanceDaoTest {

	@Autowired
	YearlyDistanceDao yearlyDao;

	@Autowired
	MonthlyDistanceDao monthlyDao;

	@Test
	void 年ごとは指定したユーザーの行だけを年の昇順で返す() {
		assertThat(yearlyDao.selectByUserId("TEST000001")).containsExactly(
				new YearlyDistance(2022, 100, 100),
				new YearlyDistance(2024, 300, 400));
	}

	@Test
	void 月ごとは指定したユーザーの行だけを年と月の昇順で返す() {
		assertThat(monthlyDao.selectByUserId("TEST000001")).containsExactly(
				new MonthlyDistance(2023, 12, 20),
				new MonthlyDistance(2024, 1, 30),
				new MonthlyDistance(2024, 2, 50));
	}

	@Test
	void 行がないユーザーは空のリストを返す() {
		assertThat(yearlyDao.selectByUserId("TEST000003")).isEmpty();
		assertThat(monthlyDao.selectByUserId("TEST000003")).isEmpty();
	}

}
