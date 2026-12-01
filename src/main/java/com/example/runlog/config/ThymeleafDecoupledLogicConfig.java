package com.example.runlog.config;

import org.springframework.beans.factory.config.BeanPostProcessor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.thymeleaf.templateresolver.AbstractTemplateResolver;

/**
 * Thymeleaf の decoupled template logic（HTML と同じ場所にある *.th.xml）を有効にする。
 * Spring Boot 4.1 には有効にするプロパティがないため、Boot が作るテンプレートリゾルバに直接設定する。
 * *.th.xml がないテンプレートは、これまでどおり HTML だけで処理される。
 */
@Configuration(proxyBeanMethods = false)
public class ThymeleafDecoupledLogicConfig {

	@Bean
	static BeanPostProcessor thymeleafDecoupledLogicEnabler() {
		return new BeanPostProcessor() {
			@Override
			public Object postProcessBeforeInitialization(Object bean, String beanName) {
				if (bean instanceof AbstractTemplateResolver resolver) {
					resolver.setUseDecoupledLogic(true);
				}
				return bean;
			}
		};
	}

}
