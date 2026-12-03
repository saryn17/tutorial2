package com.example.runlog.web;

import java.time.Clock;
import java.time.LocalDate;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

import com.example.runlog.login.LoginUserProvider;
import com.example.runlog.model.RunLogModel;
import com.example.runlog.service.RunLogData;
import com.example.runlog.service.RunLogService;

import tools.jackson.databind.json.JsonMapper;

/**
 * 走った距離の画面。
 * サーバーの役割は、データを JSON 文字列にして画面に渡すところまで。
 * 年ごとの距離を 20 年分にそろえるのはサーバー（RunLogService）が行う。
 * グラフの描画、行のない年・月の埋め方、表示範囲、タブ切替はブラウザ側（run-log.js）が行う。
 */
@Controller
public class RunLogController {

	private final LoginUserProvider loginUserProvider;

	private final RunLogService runLogService;

	private final JsonMapper jsonMapper;

	private final Clock clock;

	public RunLogController(LoginUserProvider loginUserProvider, RunLogService runLogService,
			JsonMapper jsonMapper, Clock clock) {
		this.loginUserProvider = loginUserProvider;
		this.runLogService = runLogService;
		this.jsonMapper = jsonMapper;
		this.clock = clock;
	}

	@GetMapping("/run-log")
	public String show(Model model) {
		String userId = loginUserProvider.currentUserId();
		LocalDate baseDate = LocalDate.now(clock);
		RunLogData data = runLogService.find(userId, baseDate);

		// 画面に渡すのは runLogModel の1つだけ。
		// run-log.th.xml の th:attr で、各項目を画面に出さない要素の data 属性に入れる
		RunLogModel runLogModel = new RunLogModel(
				jsonMapper.writeValueAsString(data.yearlyDistance()),
				jsonMapper.writeValueAsString(data.monthlyDistance()),
				baseDate.toString());
		model.addAttribute("runLogModel", runLogModel);
		return "run-log";
	}

}
