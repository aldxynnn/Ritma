import 'package:flutter_test/flutter_test.dart';
import 'package:ritma/core/config/app_env.dart';

void main() {
  group('AppEnvironment', () {
    test('parses known environment names case-insensitively', () {
      expect(AppEnvironment.fromName('prod'), AppEnvironment.prod);
      expect(AppEnvironment.fromName('PRODUCTION'), AppEnvironment.prod);
      expect(AppEnvironment.fromName('staging'), AppEnvironment.staging);
      expect(AppEnvironment.fromName('stage'), AppEnvironment.staging);
      expect(AppEnvironment.fromName('dev'), AppEnvironment.dev);
      expect(AppEnvironment.fromName('unknown'), AppEnvironment.dev);
    });
  });

  group('AppEnv', () {
    test('detects Supabase configuration completeness', () {
      const unconfigured = AppEnv(
        environment: AppEnvironment.dev,
        appName: 'RITMA',
        supabaseUrl: '',
        supabaseAnonKey: '',
        enableDebugLogging: true,
        enableDemoMode: false,
      );
      expect(unconfigured.hasSupabaseConfig, isFalse);
      expect(unconfigured.isProduction, isFalse);

      const configured = AppEnv(
        environment: AppEnvironment.prod,
        appName: 'RITMA',
        supabaseUrl: 'https://example.supabase.co',
        supabaseAnonKey: 'anon-key',
        enableDebugLogging: false,
        enableDemoMode: false,
      );
      expect(configured.hasSupabaseConfig, isTrue);
      expect(configured.isProduction, isTrue);
      expect(configured.forWebEntry(Uri.parse('/demo')), same(configured));

      const secretRejected = AppEnv(
        environment: AppEnvironment.dev,
        appName: 'RITMA',
        supabaseUrl: 'https://example.supabase.co',
        supabaseAnonKey: 'sb_secret_forbidden',
        enableDebugLogging: true,
        enableDemoMode: false,
      );
      expect(secretRejected.hasSupabaseConfig, isFalse);
    });
  });
}
