// 로컬 스토리지 키
const STORAGE_KEY = 'attendance_requests';

// 요청 데이터 구조
class AttendanceRequest {
    constructor(name, grade, classNum, studentNum, type, date, time, reason) {
        this.id = Date.now() + Math.random();
        this.name = name;
        this.grade = grade;
        this.classNum = classNum;
        this.studentNum = studentNum;
        this.type = type;
        this.date = date;
        this.time = time;
        this.reason = reason;
        this.status = 'pending'; // pending, approved, rejected
        this.submittedAt = new Date().toISOString();
    }
}

// 로컬 스토리지에서 요청 목록 가져오기
function getRequests() {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
}

// 로컬 스토리지에 요청 목록 저장
function saveRequests(requests) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
}

// 학생 신청 제출
function submitRequest(event) {
    event.preventDefault();
    
    const form = event.target;
    const formData = new FormData(form);
    
    // 유효성 검사
    const name = formData.get('name').trim();
    const grade = formData.get('grade');
    const classNum = formData.get('class');
    const studentNum = formData.get('number');
    const type = formData.get('type');
    const date = formData.get('date');
    const time = formData.get('time');
    const reason = formData.get('reason').trim();
    
    if (!name || !grade || !classNum || !studentNum || !type || !date || !time || !reason) {
        alert('모든 항목을 입력해주세요.');
        return;
    }
    
    // 새 요청 생성
    const request = new AttendanceRequest(
        name, grade, classNum, studentNum, type, date, time, reason
    );
    
    // 기존 요청 목록에 추가
    const requests = getRequests();
    requests.push(request);
    saveRequests(requests);
    
    // 성공 메시지
    alert('신청이 완료되었습니다!\n선생님의 승인을 기다려주세요.');
    
    // 폼 초기화
    form.reset();
}

// 선생님 페이지: 요청 목록 렌더링
function renderRequests() {
    const requests = getRequests();
    const pendingContainer = document.getElementById('pending-requests');
    const processedContainer = document.getElementById('processed-requests');
    
    if (!pendingContainer) return;
    
    const pending = requests.filter(r => r.status === 'pending');
    const processed = requests.filter(r => r.status !== 'pending');
    
    // 통계 업데이트
    document.getElementById('pending-count').textContent = pending.length;
    document.getElementById('approved-count').textContent = 
        requests.filter(r => r.status === 'approved').length;
    document.getElementById('rejected-count').textContent = 
        requests.filter(r => r.status === 'rejected').length;
    
    // 대기 중인 요청
    if (pending.length === 0) {
        pendingContainer.innerHTML = '<div class="empty-state">대기 중인 신청이 없습니다.</div>';
    } else {
        pendingContainer.innerHTML = pending.map(request => createRequestCard(request, true)).join('');
    }
    
    // 처리된 요청
    if (processed.length === 0) {
        processedContainer.innerHTML = '<div class="empty-state">처리된 신청이 없습니다.</div>';
    } else {
        processedContainer.innerHTML = processed.map(request => createRequestCard(request, false)).join('');
    }
}

// 요청 카드 HTML 생성
function createRequestCard(request, showActions) {
    const typeLabels = {
        'late': '지각',
        'early': '조퇴',
        'absent': '결석'
    };
    
    const typeClasses = {
        'late': 'type-late',
        'early': 'type-early',
        'absent': 'type-absent'
    };
    
    const statusLabels = {
        'approved': '승인됨',
        'rejected': '반려됨'
    };
    
    const statusClasses = {
        'approved': 'status-approved',
        'rejected': 'status-rejected'
    };
    
    const actionsHTML = showActions ? `
        <div class="request-actions">
            <button class="btn btn-approve" onclick="updateRequestStatus('${request.id}', 'approved')">
                승인
            </button>
            <button class="btn btn-reject" onclick="updateRequestStatus('${request.id}', 'rejected')">
                반려
            </button>
        </div>
    ` : `
        <div class="request-actions">
            <span class="status-badge ${statusClasses[request.status]}">
                ${statusLabels[request.status]}
            </span>
        </div>
    `;
    
    return `
        <div class="request-card">
            <div class="request-header">
                <div class="student-info">
                    ${request.grade}학년 ${request.classNum}반 ${request.studentNum}번 ${request.name}
                </div>
                <span class="request-type ${typeClasses[request.type]}">
                    ${typeLabels[request.type]}
                </span>
            </div>
            <div class="request-details">
                <p><strong>날짜:</strong> ${request.date} ${request.time}</p>
                <p><strong>사유:</strong> ${request.reason}</p>
                <p style="font-size: 0.85rem; opacity: 0.7;"><strong>신청 시각:</strong> ${new Date(request.submittedAt).toLocaleString('ko-KR')}</p>
            </div>
            ${actionsHTML}
        </div>
    `;
}

// 요청 상태 업데이트
function updateRequestStatus(requestId, newStatus) {
    const requests = getRequests();
    const request = requests.find(r => r.id == requestId);
    
    if (request) {
        request.status = newStatus;
        request.processedAt = new Date().toISOString();
        saveRequests(requests);
        
        const statusText = newStatus === 'approved' ? '승인' : '반려';
        alert(`${request.name} 학생의 신청이 ${statusText}되었습니다.`);
        
        renderRequests();
    }
}

// 페이지 로드 시 초기화
document.addEventListener('DOMContentLoaded', function() {
    // 학생 페이지
    const studentForm = document.getElementById('student-form');
    if (studentForm) {
        studentForm.addEventListener('submit', submitRequest);
        
        // 오늘 날짜를 기본값으로 설정
        const dateInput = document.getElementById('date');
        if (dateInput) {
            const today = new Date().toISOString().split('T')[0];
            dateInput.value = today;
        }
    }
    
    // 선생님 페이지
    const adminPage = document.getElementById('admin-page');
    if (adminPage) {
        renderRequests();
        
        // 5초마다 자동 새로고침
        setInterval(renderRequests, 5000);
    }
});
