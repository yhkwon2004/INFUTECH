import 'package:flutter_test/flutter_test.dart';
import 'package:medipole/data/models.dart';

void main() {
  test('PatientStatus.main은 잔량이 가장 적은 진행 중 투여', () {
    final s = PatientStatus.fromJson({
      'patient': {'id': 1, 'name': '김영희', 'bedLabel': '301A-1', 'nurseName': '이하늘'},
      'color': 'ORANGE', 'friendlyText': '곧 교체 시간입니다', 'deviceOnline': true,
      'infusions': [
        {'id': 1, 'channel': 1, 'drugName': 'A', 'status': 'RUNNING', 'color': 'GREEN', 'volumeMl': 500, 'remainingPct': 60},
        {'id': 2, 'channel': 2, 'drugName': 'B', 'status': 'RUNNING', 'color': 'ORANGE', 'volumeMl': 100, 'remainingPct': 20},
        {'id': 3, 'channel': 3, 'drugName': 'C', 'status': 'COMPLETED', 'color': 'GRAY', 'volumeMl': 100, 'remainingPct': 0},
      ],
    });
    expect(s.active.length, 2);
    expect(s.main!.drugName, 'B');
  });
}
