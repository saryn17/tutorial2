package com.example.runlog.web;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Set;
import java.util.TreeSet;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.junit.jupiter.api.Test;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;

/**
 * テンプレートに書く th 属性を確かめる。
 * - th.xml に th:utext、th:inline を書かない
 * - HTML 側に書いてよいのは th:ref だけ
 */
class TemplateThAttributeTest {

	/** このサンプルで使わない th 属性 */
	private static final Set<String> NOT_USED = Set.of("th:utext", "th:inline");

	/** 属性として書かれた th:xxx= を拾う（コメント中の「th:ref を付ける」のような文は拾わない） */
	private static final Pattern TH_ATTRIBUTE = Pattern.compile("\\s(th:[a-z-]+)\\s*=");

	private final PathMatchingResourcePatternResolver resolver = new PathMatchingResourcePatternResolver();

	@Test
	void thxmlにth_utextとth_inlineを書かない() throws IOException {
		Resource[] files = resolver.getResources("classpath:templates/**/*.th.xml");
		assertThat(files).isNotEmpty();
		for (Resource file : files) {
			assertThat(thAttributes(file)).as(file.getFilename()).isNotEmpty().doesNotContainAnyElementsOf(NOT_USED);
		}
	}

	@Test
	void HTMLに書くth属性はth_refだけ() throws IOException {
		Resource[] files = resolver.getResources("classpath:templates/**/*.html");
		assertThat(files).isNotEmpty();
		for (Resource file : files) {
			assertThat(thAttributes(file)).as(file.getFilename()).isSubsetOf(Set.of("th:ref"));
		}
	}

	private static Set<String> thAttributes(Resource file) throws IOException {
		String text = file.getContentAsString(StandardCharsets.UTF_8);
		Set<String> found = new TreeSet<>();
		Matcher m = TH_ATTRIBUTE.matcher(text);
		while (m.find()) {
			found.add(m.group(1));
		}
		return found;
	}

}
