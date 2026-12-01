package com.example.runlog.dao;

import java.util.List;

import org.seasar.doma.Dao;
import org.seasar.doma.Select;
import org.seasar.doma.boot.ConfigAutowireable;

import com.example.runlog.entity.MonthlyDistance;

@Dao
@ConfigAutowireable
public interface MonthlyDistanceDao {

	/**
	 * ユーザーの月ごとの走った距離を、年・月の昇順で返す。
	 */
	@Select
	List<MonthlyDistance> selectByUserId(String userId);

}
