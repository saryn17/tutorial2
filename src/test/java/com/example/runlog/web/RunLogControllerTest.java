package com.example.runlog.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.model;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.example.runlog.login.LoginUserProvider;
import com.example.runlog.model.RunLogModel;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@SpringBootTest(properties = "spring.sql.init.data-locations=classpath:test-data.sql")
@AutoConfigureMockMvc
class RunLogControllerTest {

	@TestConfiguration
	static class FixedClockConfig {

		/** UTC では 2026-03-14、日本時間では 2026-03-15 になる時刻に固定する */
		@Bean
		@Primary
		Clock fixedClock() {
			return Clock.fixed(Instant.parse("2026-03-14T15:30:00Z"), ZoneId.of("Asia/Tokyo"));
		}

	}

	@Autowired
	MockMvc mockMvc;

	@Autowired
	JsonMapper jsonMapper;

	@MockitoBean
	LoginUserProvider loginUserProvider;

	@Test
	void ログイン中のユーザーの年ごとと月ごとをJSONで渡し基準日を日本時間の日付で渡す() throws Exception {
		when(loginUserProvider.currentUserId()).thenReturn("TEST000001");

		String html = render(get("/run-log"));

		assertThat(json(attr(html, "yearly-distance-data", "data-yearly"))).isEqualTo(json("""
				[{"year":2022,"distance":100,"totalDistance":100},
				 {"year":2024,"distance":300,"totalDistance":400}]
				"""));
		assertThat(json(attr(html, "monthly-distance-data", "data-monthly"))).isEqualTo(json("""
				[{"year":2023,"month":12,"distance":20},
				 {"year":2024,"month":1,"distance":30},
				 {"year":2024,"month":2,"distance":50}]
				"""));
		assertThat(attr(html, "base-date", "data-base-date")).isEqualTo("2026-03-15");

		// 値は data 属性だけに入り、要素の中身は空のまま
		assertThat(html)
				.containsPattern("<div id=\"yearly-distance-data\"[^>]*></div>")
				.containsPattern("<div id=\"monthly-distance-data\"[^>]*></div>")
				.containsPattern("<div id=\"base-date\"[^>]*></div>");
	}

	@Test
	void 画面にはrunLogModelだけを渡しJSONの文字列は年ごとと月ごとの2つ() throws Exception {
		when(loginUserProvider.currentUserId()).thenReturn("TEST000001");

		Object attribute = mockMvc.perform(get("/run-log"))
				.andExpect(status().isOk())
				.andExpect(model().attributeDoesNotExist("yearlyDistanceJson", "monthlyDistanceJson", "baseDate"))
				.andReturn()
				.getModelAndView()
				.getModel()
				.get("runLogModel");

		assertThat(attribute).isInstanceOf(RunLogModel.class);
		RunLogModel runLogModel = (RunLogModel) attribute;
		assertThat(json(runLogModel.yearlyDistanceJson()).isArray()).isTrue();
		assertThat(json(runLogModel.yearlyDistanceJson())).hasSize(2);
		assertThat(json(runLogModel.monthlyDistanceJson()).isArray()).isTrue();
		assertThat(json(runLogModel.monthlyDistanceJson())).hasSize(3);
		assertThat(runLogModel.baseDate()).isEqualTo("2026-03-15");
	}

	@Test
	void ユーザーIDは画面に出さない() throws Exception {
		when(loginUserProvider.currentUserId()).thenReturn("TEST000001");

		String html = render(get("/run-log"));

		assertThat(html).doesNotContain("TEST000001").doesNotContain("userId");
	}

	@Test
	void URLに他のユーザーIDを付けてもログイン中のユーザーのデータを返す() throws Exception {
		when(loginUserProvider.currentUserId()).thenReturn("TEST000001");

		String html = render(get("/run-log").param("userId", "TEST000002"));

		assertThat(json(attr(html, "yearly-distance-data", "data-yearly")).get(0).get("distance").asLong()).isEqualTo(100);
		assertThat(html).doesNotContain("999");
	}

	@Test
	void 行がないユーザーは空の配列を渡す() throws Exception {
		when(loginUserProvider.currentUserId()).thenReturn("TEST000003");

		String html = render(get("/run-log"));

		assertThat(attr(html, "yearly-distance-data", "data-yearly")).isEqualTo("[]");
		assertThat(attr(html, "monthly-distance-data", "data-monthly")).isEqualTo("[]");
	}

	@Test
	void 二十年の中に行がないユーザーには二十年の最初の年に距離0の行を1つ渡す() throws Exception {
		when(loginUserProvider.currentUserId()).thenReturn("TEST000004");

		String html = render(get("/run-log"));

		// 基準日 2026-03-15 → 20 年は 2007〜2026 年。2006 年の行は渡さず、その合計で 2007 年の行を作る
		assertThat(json(attr(html, "yearly-distance-data", "data-yearly"))).isEqualTo(json("""
				[{"year":2007,"distance":0,"totalDistance":3520}]
				"""));
		assertThat(attr(html, "monthly-distance-data", "data-monthly")).isEqualTo("[]");
	}

	@Test
	void th属性は出力に残らず共通ヘッダーとフッターに置き換わる() throws Exception {
		when(loginUserProvider.currentUserId()).thenReturn("TEST000001");

		String html = render(get("/run-log"));

		// コメントの中の「th:ref」は対象外。属性として残っていないかを見る
		assertThat(html).doesNotContainPattern("\\sth:[a-z-]+=");
		assertThat(html).contains("<header class=\"common-header\">").contains("<footer class=\"common-footer\">");
		assertThat(html).doesNotContain(">共通ヘッダー</div>").doesNotContain(">共通フッター</div>");
	}

	private String render(MockHttpServletRequestBuilder request) throws Exception {
		return mockMvc.perform(request)
				.andExpect(status().isOk())
				.andReturn()
				.getResponse()
				.getContentAsString(StandardCharsets.UTF_8);
	}

	/** id で要素を探して、指定した属性の値を取り出し、Thymeleaf がエスケープした文字を戻す */
	private static String attr(String html, String id, String name) {
		Matcher m = Pattern.compile("<div id=\"" + id + "\"[^>]*\\s" + name + "=\"([^\"]*)\"").matcher(html);
		assertThat(m.find()).as(id + " の要素に " + name + " がない").isTrue();
		return m.group(1)
				.replace("&quot;", "\"")
				.replace("&#39;", "'")
				.replace("&lt;", "<")
				.replace("&gt;", ">")
				.replace("&amp;", "&");
	}

	private JsonNode json(String text) {
		return jsonMapper.readTree(text);
	}

}
