package com.example.runlog.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.runlog.dao.MonthlyDistanceDao;
import com.example.runlog.dao.YearlyDistanceDao;

/**
 * 走った距離の画面のデータを取る。
 * 画面を開いたときに、テーブルごとに1回ずつ、合計2回 SELECT する。
 * タブの切替はブラウザ側で行うので、タブを押してもここは呼ばれない。
 */
@Service
public class RunLogService {

	private final YearlyDistanceDao yearlyDistanceDao;

	private final MonthlyDistanceDao monthlyDistanceDao;

	public RunLogService(YearlyDistanceDao yearlyDistanceDao, MonthlyDistanceDao monthlyDistanceDao) {
		this.yearlyDistanceDao = yearlyDistanceDao;
		this.monthlyDistanceDao = monthlyDistanceDao;
	}

	@Transactional(readOnly = true)
	public RunLogData find(String userId) {
		return new RunLogData(
				yearlyDistanceDao.selectByUserId(userId),
				monthlyDistanceDao.selectByUserId(userId));
	}

}
