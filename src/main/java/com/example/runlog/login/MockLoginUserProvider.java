package com.example.runlog.login;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * サンプル用。ログイン処理を省略し、設定値 mock.login-user-id をログイン中のユーザーIDとして返す。
 * ログインのあるアプリでは、認証情報（Spring Security の Authentication など）からユーザーIDを取る実装に差し替える。
 */
@Component
public class MockLoginUserProvider implements LoginUserProvider {

	private final String userId;

	public MockLoginUserProvider(@Value("${mock.login-user-id}") String userId) {
		this.userId = userId;
	}

	@Override
	public String currentUserId() {
		return userId;
	}

}
