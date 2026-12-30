// 이 파일을 secrets.h 로 복사해 값을 넣는다. secrets.h 는 git에 올리지 않는다 (.gitignore).
// 값은 시리얼 명령(wifi / mqtt)으로도 바꿀 수 있고, 그 값이 NVS에 저장되어 우선한다.
#pragma once
#define WIFI_SSID     ""
#define WIFI_PASSWORD ""
#define MQTT_URI      "mqtt://192.168.0.10:1883"   // 브로커 주소. TLS: "mqtts://host:8883"
#define MQTT_USER     ""
#define MQTT_PASSWORD ""
