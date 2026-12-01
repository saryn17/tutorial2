package com.example.runlog.dao;

import java.util.List;

import org.seasar.doma.Dao;
import org.seasar.doma.Select;
import org.seasar.doma.boot.ConfigAutowireable;

import com.example.runlog.entity.YearlyDistance;

@Dao
@ConfigAutowireable
public interface YearlyDistanceDao {

	/**
	 * ユーザーの年ごとの走った距離を、年の昇順で返す。
	 */
	@Select
	List<YearlyDistance> selectByUserId(String userId);

}
