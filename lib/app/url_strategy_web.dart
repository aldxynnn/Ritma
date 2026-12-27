import 'package:flutter_web_plugins/url_strategy.dart';
import 'package:web/web.dart' as web;

void openLocalDemo() => web.window.location.assign('/demo');
void openCloudLogin() => web.window.location.replace('/auth/sign-in');

/// Uses clean HTML5 History path URLs on Flutter Web (e.g. `/auth/sign-in`).
void configureAppUrlStrategy() {
  usePathUrlStrategy();
}
