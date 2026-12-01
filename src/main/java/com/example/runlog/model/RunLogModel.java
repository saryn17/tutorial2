package com.example.runlog.model;

/**
 * 走った距離の画面に渡す値。
 * run-log.th.xml の th:attr で、画面に出さない要素の data 属性にそのまま入れる。
 *
 * @param yearlyDistanceJson  年ごとの距離。JSON 配列の文字列（年の昇順）。キーは year、distance、totalDistance。行がなければ []
 * @param monthlyDistanceJson 月ごとの距離。JSON 配列の文字列（年・月の昇順）。キーは year、month、distance。行がなければ []
 * @param baseDate            基準日。日本時間の日付を yyyy-MM-dd で表した文字列。JSON ではない
 */
public record RunLogModel(String yearlyDistanceJson, String monthlyDistanceJson, String baseDate) {
}
