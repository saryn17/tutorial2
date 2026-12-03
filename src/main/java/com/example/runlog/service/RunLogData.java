package com.example.runlog.service;

import java.util.List;

import com.example.runlog.entity.MonthlyDistance;
import com.example.runlog.entity.YearlyDistance;

/**
 * DB から取った、走った距離の一覧。
 * 画面には直接渡さない。Controller が JSON の文字列にして RunLogModel に入れる。
 *
 * @param yearlyDistance  年ごとの距離（年の昇順）。基準日の年を含めて 20 年分にそろえたもの。
 *                        「これまでの合計」タブと「年ごと」タブの両方で使う
 * @param monthlyDistance 月ごとの距離（年・月の昇順）
 */
public record RunLogData(List<YearlyDistance> yearlyDistance, List<MonthlyDistance> monthlyDistance) {
}
