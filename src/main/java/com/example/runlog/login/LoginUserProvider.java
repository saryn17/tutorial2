package com.example.runlog.login;

/**
 * ログイン中のユーザーIDを返す。
 * 画面（リクエストパラメータ）からはユーザーIDを受け取らない。
 * 受け取ると、URL のユーザーIDを書き換えるだけで他のユーザーの記録が見えてしまうため。
 */
public interface LoginUserProvider {

	String currentUserId();

}
