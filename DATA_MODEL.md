# 데이터
대화는 localStorage.sceneNotes에 저장한다. note.id와 items의 순번이 장면 버전을 지정한다. items[0]은 첫 질문이다. result의 start, change, end가 원문과 키워드를 갖는다.
IndexedDB scene-observations v1의 entries는 id, note(대화 ID), title, version, source(0~2), v(저장 당시 result와 그림 정보), xy(선택적 퍼센트 좌표), label, memo, custom, status를 갖는다. 같은 대화·버전·문장·단서명은 한 건으로 처리한다. 상태는 관심, 보류, 제외다. 제외는 삭제하지 않으며 전체와 제외 필터에서 복구할 수 있다. 이후 장면 삭제나 순번 변경을 도입하기 전에 불변 버전 ID를 도입한다.
