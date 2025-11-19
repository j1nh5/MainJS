document.addEventListener('DOMContentLoaded', () => {
    fetch('tp_login_202102631.php?session_check=1')
        .then(res => res.json())
        .then(data => {
            if (data.status !== 'success') {
                document.body.innerHTML =
                    '<div style="text-align:center;padding:120px;font-size:2em;">로그인이 필요합니다.<br><a href="tp_login_202102631.html" class="board-btn" style="margin-top:30px;">로그인 페이지로 이동</a></div>';
                throw 'block';
            }
        })
        .catch(() => {});

    let currentUser = null;
    function getCurrentUser(cb) {
        fetch('tp_login_202102631.php?session_user=1')
            .then(res => res.json())
            .then(data => {
                if (data.status === 'success') { cb(data.userid, data.username); }
            });
    }

    let userLikes = [];
    function loadLikes(cb) {
        fetch('tp_main_202102631.php?action=get_likes')
            .then(res => res.json())
            .then(data => {
                userLikes = data.likes || [];
                if (cb) cb();
            });
    }
    function toggleLike(board, postId, cb) {
        fetch('tp_main_202102631.php', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({action: 'toggle_like', board: board, id: postId})
        }).then(res => res.json()).then(data => {
            loadLikes(() => { if (cb) cb(); });
        });
    }
    window.toggleLike = toggleLike;

    function getPostLikes(board, postId, cb) {
        fetch(`tp_main_202102631.php?action=get_post_likes&board=${board}&id=${postId}`)
            .then(res => res.json())
            .then(data => { cb(data.count || 0); });
    }

    function setActiveMenu(target) {
        document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
        const menu = document.querySelector(`.nav-link[data-content="${target}"]`);
        if (menu) menu.classList.add('active');
    }

    const navLinks = document.querySelectorAll('.nav-link');
    const contentSections = document.querySelectorAll('.content-section');
    const homeLink = document.getElementById('home-link');
    navLinks.forEach(link => {
        link.addEventListener('click', (event) => {
            event.preventDefault();
            const targetId = link.getAttribute('data-content');
            contentSections.forEach(section => section.style.display = 'none');
            document.getElementById(targetId + '-section').style.display = 'block';
            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
            if (targetId === 'map' && !window.__map_loaded) {
                window.__map_loaded = true;
                initializeMap();
            }
            if (targetId === 'tips') showTipsList(1);
            if (targetId === 'anonymous') showAnonymousList(1);
            if (targetId === 'mypage') showMypage();
        });
    });
    homeLink.addEventListener('click', (event) => {
        event.preventDefault();
        contentSections.forEach(section => section.style.display = 'none');
        document.getElementById('welcome-section').style.display = 'block';
        navLinks.forEach(l => l.classList.remove('active'));
    });

    let map = null;
    let marker = null;
    let facilityMarkers = [];
    window.__map_loaded = false;
    function initializeMap() {
        const center = new naver.maps.LatLng(36.36408016982565, 127.34771961836955);
        map = new naver.maps.Map('map', {
            center: center,
            zoom: 17
        });
        marker = null;
        facilityMarkers = [];
    }
    const resultsBox = document.getElementById('search-results');
    const facilityType = document.getElementById('facility-type');
    const facilityBtn = document.getElementById('facility-search-btn');
    const facilityBox = document.getElementById('facility-results');

    function searchAddress(query) {
        if (!window.naver || !window.naver.maps || !map) return;
        naver.maps.Service.geocode({ query: query }, (status, response) => {
            if (status !== naver.maps.Service.Status.OK) {
                resultsBox.innerHTML = "<span style='color:red'>주소 검색에 실패했습니다.</span>";
                return;
            }
            const items = response.v2.addresses;
            if (!items || items.length === 0) {
                resultsBox.innerHTML = "<span style='color:red'>검색 결과가 없습니다.</span>";
                return;
            }
            let listHtml = "<span style='font-weight:bold;'>검색 결과:</span><ul style='padding-left:0;'>";
            items.forEach(function (item, idx) {
                let addr = item.roadAddress || item.jibunAddress || item.address || '';
                let disp = addr || (item.addressElements ? item.addressElements.map(a => a.shortName).join(' ') : '') || item.region || "[주소정보없음]";
                listHtml += `<li 
                    style="cursor:pointer; margin-bottom:5px; list-style:none; background:#f3f3f3; border-radius:6px; padding:6px;"
                    data-lat="${item.y}" data-lng="${item.x}"
                    onclick="window.selectAddress(${idx})"
                >${disp}</li>`;
            });
            listHtml += "</ul>";
            resultsBox.innerHTML = listHtml;
            window.selectAddress = function (idx) {
                let item = items[idx];
                let lat = parseFloat(item.y);
                let lng = parseFloat(item.x);
                let newCenter = new naver.maps.LatLng(lat, lng);
                map.setCenter(newCenter);
                map.setZoom(17);

                if (marker) marker.setMap(null);
                marker = new naver.maps.Marker({
                    position: newCenter,
                    map: map,
                    color: "#3696F6"
                });
                resultsBox.innerHTML = `<span style='color:#523be4;'>선택: ${item.roadAddress || item.jibunAddress || item.address || ''}</span>`;
                facilityBox.innerHTML = '';
                facilityMarkers.forEach(m => m.setMap(null));
                facilityMarkers = [];
            };
        });
    }

    document.addEventListener('click', function (e) {
        if (e.target && e.target.id === 'map-search-btn') {
            const query = document.getElementById('map-query').value.trim();
            if (query.length < 2) {
                alert('검색어를 입력하세요!');
                return;
            }
            searchAddress(query);
        }
    });
    document.addEventListener('keydown', function (e) {
        if (e.target && e.target.id === 'map-query' && e.key === 'Enter') {
            document.getElementById('map-search-btn').click();
        }
    });

    const facilityData = {
        "버스정류장": [
            { name: "궁동", lat: 36.36079903958014, lng: 127.34955735418623 },
            { name: "다솔아파트", lat: 36.361360149719104, lng: 127.34719498875586 }
        ],
        "학교": [
            { name: "충남대학교", lat: 36.368725949053925, lng: 127.346865566185 },
            { name: "봉암초등학교", lat: 36.36408016982565, lng: 127.34771961836955 }
        ],
        "편의점": [
            { name: "CU 궁동로데오점", lat: 36.36290896433382, lng: 127.34838293682203 },
            { name: "이마트24 R충남대로데오점", lat: 36.36288880412638, lng: 127.34756947010287 },
            { name: "GS25 궁동타운점", lat: 36.36270136692475, lng: 127.35003661653964 },
            { name: "이마트24 대전뉴궁동점", lat: 36.36268406126514, lng: 127.35056021861598 },
            { name: "세븐일레븐 대전충대타운점", lat: 36.36175219969642, lng: 127.34872875340295 }
        ]
    };
    facilityBtn && facilityBtn.addEventListener('click', () => {
        if (!map) return;
        facilityBox.innerHTML = "";
        facilityMarkers.forEach(m => m.setMap(null));
        facilityMarkers = [];
        let type = facilityType.value;
        let places = facilityData[type] || [];
        if (!places.length) {
            facilityBox.innerHTML = `<span style='color:red'>등록된 ${type} 시설이 없습니다.</span>`;
            return;
        }
        let listStr = `<span>주변 ${type} (${places.length}개):</span><ul>`;
        places.forEach((place, idx) => {
            let markerObj = new naver.maps.Marker({
                position: new naver.maps.LatLng(place.lat, place.lng),
                map: map,
                icon: {
                    content: `<svg width="36" height="36" viewBox="0 0 36 36">
                        <path d="M18 4 C23 4, 32 12, 18 33 C4 12, 13 4, 18 4 Z" fill="#FF5959" stroke="#7A0026" stroke-width="2"/>
                        <circle cx="18" cy="15" r="6" fill="#fff" />
                    </svg>`,
                    size: new naver.maps.Size(36,36),
                    anchor: new naver.maps.Point(18,36)
                },
                title: place.name
            });
            facilityMarkers.push(markerObj);
            let infoWin = new naver.maps.InfoWindow({
                content: `<div style="padding:8px;">${place.name}</div>`
            });
            naver.maps.Event.addListener(markerObj, "click", function () {
                infoWin.open(map, markerObj);
            });
            listStr += `<li style='cursor:pointer;' onclick='window.moveToFacility(${idx})'>${place.name}</li>`;
        });
        listStr += "</ul>";
        facilityBox.innerHTML = listStr;
        window.moveToFacility = function (idx) {
            let place = places[idx];
            map.setCenter(new naver.maps.LatLng(place.lat, place.lng));
            map.setZoom(18);
        };
    });

    const BOARD_PAGE_SIZE = 10;
    const filledHeartSVG = `<svg class="like-heart-svg" width="28" height="28" viewBox="0 0 28 28" fill="#9b8ae6" xmlns="http://www.w3.org/2000/svg"><path d="M14 24s-7.5-5.64-10.81-9.03A6.89 6.89 0 0 1 7.12 5.02a6.06 6.06 0 0 1 6.88 2.77A6.06 6.06 0 0 1 20.89 5a6.89 6.89 0 0 1 3.94 9.95C21.5 18.36 14 24 14 24z"/></svg>`;
    const emptyHeartSVG = `<svg class="like-heart-svg" width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="#9b8ae6" stroke-width="2.3" xmlns="http://www.w3.org/2000/svg"><path d="M14 24s-7.5-5.64-10.81-9.03A6.89 6.89 0 0 1 7.12 5.02a6.06 6.06 0 0 1 6.88 2.77A6.06 6.06 0 0 1 20.89 5a6.89 6.89 0 0 1 3.94 9.95C21.5 18.36 14 24 14 24z"/></svg>`;
    function showSection(sections, targetId) {
        sections.forEach(id => {
            let el = document.getElementById(id);
            if (el) el.style.display = (id === targetId) ? 'block' : 'none';
        });
    }

    window.showAnonymousList = function (page = 1) {
        setActiveMenu('anonymous');
        loadLikes(() => {
            showSection(['anonymous-list-section', 'anonymous-detail-section', 'anonymous-write-section'], 'anonymous-list-section');
            fetch('tp_main_202102631.php?action=get_posts&board=anonymous')
                .then(res => res.json())
                .then(data => {
                    let boards = (data.posts || []);
                    let total = boards.length, totalPages = Math.max(1, Math.ceil(total / BOARD_PAGE_SIZE)), start = (page - 1) * BOARD_PAGE_SIZE, end = start + BOARD_PAGE_SIZE;
                    let html = `<button id="anonymous-write-btn" class="board-btn">글쓰기</button>
                    <ul style="padding-left:0;margin-top:18px;">`
                        + boards.slice(start, end).map(post => {
                            let likeBtn = `<button class="like-btn" onclick="toggleLike('anonymous',${post.id},()=>showAnonymousList(${page}))">
                                ${userLikes.includes(post.id) ? filledHeartSVG : emptyHeartSVG}
                            </button>
                            <span class="like-count" id="anon-like-cnt-${post.id}"></span>`;
                            return `<li class="board-list-item" onclick="showAnonymousDetail(${post.id})">
                            <b style="color:#523be4">${post.title && post.title.length > 25 ? post.title.slice(0, 25) + '...' : post.title || '[제목없음]'}</b>
                            <span style="font-size:0.93em;margin-left:8px;color:#999;">· ${post.created}</span>
                            <div style="float:right;">${likeBtn}</div>
                        </li>`;
                        }).join('') + `</ul>
                    <div class="board-pager">
                        <button id="anonymous-prevPageBtn" class="board-pager-btn" ${page == 1 ? 'disabled' : ''}>이전</button>
                        <span class="board-pager-info"> ${page} / ${totalPages} 페이지 </span>
                        <button id="anonymous-nextPageBtn" class="board-pager-btn" ${page == totalPages ? 'disabled' : ''}>다음</button>
                    </div>`;
                    document.getElementById('anonymous-list-section').innerHTML = html;
                    document.getElementById('anonymous-write-btn').onclick = () => showAnonymousWrite();
                    setTimeout(() => {
                        boards.slice(start, end).forEach(post => { getPostLikes('anonymous', post.id, function (cnt) { document.getElementById('anon-like-cnt-' + post.id).innerText = cnt; }); });
                        if (document.getElementById('anonymous-prevPageBtn')) document.getElementById('anonymous-prevPageBtn').onclick = () => showAnonymousList(page - 1);
                        if (document.getElementById('anonymous-nextPageBtn')) document.getElementById('anonymous-nextPageBtn').onclick = () => showAnonymousList(page + 1);
                    }, 0);
                });
        });
    };

    window.showAnonymousDetail = function (id) {
        setActiveMenu('anonymous');
        if (document.getElementById('mypage-section')) document.getElementById('mypage-section').style.display = 'none';
        if (document.getElementById('anonymous-section')) document.getElementById('anonymous-section').style.display = 'block';

        loadLikes(() => {
            showSection(['anonymous-list-section', 'anonymous-detail-section', 'anonymous-write-section'], 'anonymous-detail-section');
            fetch('tp_main_202102631.php?action=get_posts&board=anonymous')
                .then(res => res.json())
                .then(data => {
                    let post = (data.posts || []).find(el => el.id == id);
                    getCurrentUser((userid, username) => {
                        let isMine = (post.author === username || post.author === userid);
                        let likeBtn = `<button class="like-btn" onclick="toggleLike('anonymous',${post.id},()=>showAnonymousDetail(${id}))">
                            ${userLikes.includes(post.id) ? filledHeartSVG : emptyHeartSVG}
                        </button>
                        <span class="like-count" id="anon-like-cnt-detail-${post.id}"></span>`;
                        let deleteBtn = isMine
                            ? `<button class="board-btn board-btn-secondary" style="margin-left:12px;" onclick="deleteMyPost('anonymous',${post.id})">삭제</button>`
                            : '';
                        let html = `<div class="board-detail-card">
                        <h3 style="margin-top:0;">${post.title||"[제목없음]"}</h3>
                        <div style="color:#9b8ae6;font-weight:bold;">익명</div>
                        <div style="color:#888;margin-bottom:12px;">${post.created}</div>
                        <div style="font-size:1em;padding-bottom:12px;">${post.content}</div>
                        <hr/><div>${likeBtn}${deleteBtn}</div>
                        <div id="anonymous-comments-section"></div>
                        <button onclick="showAnonymousList(1)" class="board-btn" style="margin-top:16px;">목록으로</button>
                    </div>`;
                        document.getElementById('anonymous-detail-section').innerHTML = html;
                        getPostLikes('anonymous', post.id, function (cnt) { document.getElementById('anon-like-cnt-detail-' + post.id).innerText = cnt; });
                        showAnonymousComments(id);
                    });
                });
        });
    };
        window.showAnonymousWrite = function () {
        showSection(['anonymous-list-section', 'anonymous-detail-section', 'anonymous-write-section'], 'anonymous-write-section');
        document.getElementById('anonymous-write-section').innerHTML = `
            <form id="anonymous-write-form">
                <input type="text" id="anonymous-title" placeholder="제목 (예: 벽소음 해결법, 방 추천 등)" style="width:100%;margin-bottom:13px;border-radius:8px;padding:7px 11px;font-size:1.1em;border:1.5px solid #9b8ae6;" />
                <textarea id="anonymous-content" rows="4" placeholder="자취 경험 또는 고민을 남겨주세요" style="width:100%;border-radius:8px;margin-bottom:13px;padding:7px 11px;font-size:1.1em;border:1.5px solid #9b8ae6;"></textarea>
                <button type="submit" class="board-btn" style="margin-bottom:10px;">등록</button>
                <button type="button" id="anonymous-write-cancel" class="board-btn board-btn-secondary">취소</button>
            </form>`;
        document.getElementById('anonymous-write-cancel').onclick = () => showAnonymousList(1);
        document.getElementById('anonymous-write-form').onsubmit = function (e) {
            e.preventDefault();
            getCurrentUser(function (userid, username) {
                let title = document.getElementById('anonymous-title').value.trim();
                let content = document.getElementById('anonymous-content').value.trim();
                if (title.length < 2 || content.length < 2) return alert('제목/내용을 입력하세요!');
                let fd = new FormData();
                fd.append('action', 'write_post');
                fd.append('board', 'anonymous');
                fd.append('title', title);
                fd.append('content', content);
                fd.append('author', username);
                fetch('tp_main_202102631.php', {method: 'POST', body: fd})
                    .then(res => res.json())
                    .then(_ => showAnonymousList(1));
            });
        }
    };

    window.showAnonymousComments = function (postId) {
        document.getElementById('anonymous-comments-section').innerHTML = `<div style="margin:10px 0;color:#aaa;">댓글 (준비중)</div>`;
    };

    window.showTipsList = function (page = 1) {
        setActiveMenu('tips');
        loadLikes(() => {
            showSection(['tips-list-section', 'tips-detail-section', 'tips-write-section'], 'tips-list-section');
            fetch('tp_main_202102631.php?action=get_posts&board=tips')
                .then(res => res.json())
                .then(data => {
                    let boards = (data.posts || []);
                    let total = boards.length, totalPages = Math.max(1, Math.ceil(total / BOARD_PAGE_SIZE)), start = (page - 1) * BOARD_PAGE_SIZE, end = start + BOARD_PAGE_SIZE;
                    let html = `<button id="tips-write-btn" class="board-btn">글쓰기</button>
                    <ul style="padding-left:0;margin-top:18px;">`
                        + boards.slice(start, end).map(post => {
                            let likeBtn = `<button class="like-btn" onclick="toggleLike('tips',${post.id},()=>showTipsList(${page}))">
                                ${userLikes.includes(post.id) ? filledHeartSVG : emptyHeartSVG}
                            </button>
                            <span class="like-count" id="tips-like-cnt-${post.id}"></span>`;
                            return `<li class="board-list-item" onclick="showTipsDetail(${post.id})" style="position:relative;">
                            <b style="color:#523be4">${post.title.length > 20 ? post.title.slice(0, 20) + '...' : post.title}</b>
                            <span style="font-size:0.93em;margin-left:8px;color:#999;">· ${post.created}</span>
                            <div style="color:#777;font-size:0.97em;margin-top:3px;">${post.author || '익명'}</div>
                            <div style="float:right;">${likeBtn}</div>
                        </li>`;
                        }).join('') + `</ul>
                    <div class="board-pager">
                        <button id="tips-prevPageBtn" class="board-pager-btn" ${page == 1 ? 'disabled' : ''}>이전</button>
                        <span class="board-pager-info"> ${page} / ${totalPages} 페이지 </span>
                        <button id="tips-nextPageBtn" class="board-pager-btn" ${page == totalPages ? 'disabled' : ''}>다음</button>
                    </div>`;
                    document.getElementById('tips-list-section').innerHTML = html;
                    document.getElementById('tips-write-btn').onclick = () => showTipsWrite();
                    setTimeout(() => {
                        boards.slice(start, end).forEach(post => { getPostLikes('tips', post.id, function (cnt) { document.getElementById('tips-like-cnt-' + post.id).innerText = cnt; }); });
                        if (document.getElementById('tips-prevPageBtn')) document.getElementById('tips-prevPageBtn').onclick = () => showTipsList(page - 1);
                        if (document.getElementById('tips-nextPageBtn')) document.getElementById('tips-nextPageBtn').onclick = () => showTipsList(page + 1);
                    }, 0);
                });
        });
    };

    window.showTipsDetail = function (id) {
        setActiveMenu('tips');
        if (document.getElementById('mypage-section')) document.getElementById('mypage-section').style.display = 'none';
        if (document.getElementById('tips-section')) document.getElementById('tips-section').style.display = 'block';

        loadLikes(() => {
            showSection(['tips-list-section', 'tips-detail-section', 'tips-write-section'], 'tips-detail-section');
            fetch('tp_main_202102631.php?action=get_posts&board=tips')
                .then(res => res.json())
                .then(data => {
                    let post = (data.posts || []).find(el => el.id == id);
                    getCurrentUser((userid, username) => {
                        let isMine = (post.author === username || post.author === userid);
                        let likeBtn = `<button class="like-btn" onclick="toggleLike('tips',${post.id},()=>showTipsDetail(${id}))">
                            ${userLikes.includes(post.id) ? filledHeartSVG : emptyHeartSVG}
                        </button>
                        <span class="like-count" id="tips-like-cnt-detail-${post.id}"></span>`;
                        let deleteBtn = isMine
                            ? `<button class="board-btn board-btn-secondary" style="margin-left:12px;" onclick="deleteMyPost('tips',${post.id})">삭제</button>`
                            : '';
                        let html = `<div class="board-detail-card">
                        <h3 style="margin-top:0;">${post.title}</h3>
                        <div style="color:#9b8ae6;font-weight:bold;">${post.author || '익명'}</div>
                        <div style="color:#888;margin-bottom:12px;">${post.created}</div>
                        <div style="font-size:1em;padding-bottom:12px;">${post.content}</div>
                        <hr/><div>${likeBtn}${deleteBtn}</div>
                        <div id="tips-comments-section"></div>
                        <button onclick="showTipsList(1)" class="board-btn" style="margin-top:16px;">목록으로</button>
                    </div>`;
                        document.getElementById('tips-detail-section').innerHTML = html;
                        getPostLikes('tips', post.id, function (cnt) { document.getElementById('tips-like-cnt-detail-' + post.id).innerText = cnt; });
                        showTipsComments(id);
                    });
                });
        });
    };

    window.showTipsWrite = function () {
        showSection(['tips-list-section', 'tips-detail-section', 'tips-write-section'], 'tips-write-section');
        document.getElementById('tips-write-section').innerHTML = `
            <form id="tips-write-form">
                <input type="text" id="tips-title" placeholder="제목 (예: 가성비 과자 추천)" style="width:100%;margin-bottom:13px;border-radius:8px;padding:7px 11px;font-size:1.1em;border:1.5px solid #9b8ae6;" />
                <textarea id="tips-content" rows="4" placeholder="내용 (예: 초코하임 추천!)" style="width:100%;border-radius:8px;margin-bottom:13px;padding:7px 11px;font-size:1.1em;border:1.5px solid #9b8ae6;"></textarea>
                <button type="submit" class="board-btn" style="margin-bottom:10px;">등록</button>
                <button type="button" id="tips-write-cancel" class="board-btn board-btn-secondary">취소</button>
            </form>`;
        document.getElementById('tips-write-cancel').onclick = () => showTipsList(1);
        document.getElementById('tips-write-form').onsubmit = function (e) {
            e.preventDefault();
            getCurrentUser(function (userid, username) {
                let title = document.getElementById('tips-title').value.trim();
                let content = document.getElementById('tips-content').value.trim();
                if (title.length < 2 || content.length < 2) return alert('제목/내용을 입력하세요!');
                let fd = new FormData();
                fd.append('action', 'write_post');
                fd.append('board', 'tips');
                fd.append('title', title);
                fd.append('content', content);
                fd.append('author', username);
                fetch('tp_main_202102631.php', {method: 'POST', body: fd})
                    .then(res => res.json())
                    .then(_ => showTipsList(1));
            });
        }
    };

    window.showTipsComments = function (postId) {
        document.getElementById('tips-comments-section').innerHTML = `<div style="margin:10px 0;color:#aaa;">댓글 (준비중)</div>`;
    };

    window.showMypage = function () {
        setActiveMenu('mypage');
        showSection(['mypage-section'], 'mypage-section');
        getCurrentUser((userid, username) => {
            let html = `<h2>마이페이지</h2>
                <button id="logout-btn" class="board-btn" style="float:right;">로그아웃</button>
                <div style="margin:30px 0 12px 0;">
                    <b>${username} (${userid}) 님 환영합니다!</b><br>
                    <button class="board-btn" id="mypage-my-posts-btn">내가 쓴 글</button>
                    <button class="board-btn" id="mypage-my-likes-btn">내 좋아요 글</button>
                </div>
                <div id="mypage-list-box"></div>`;
            document.getElementById('mypage-section').innerHTML = html;
            document.getElementById('logout-btn').onclick = function () {
                fetch("tp_login_202102631.php?logout=1").then(_ => {
                    window.location.href = "tp_login_202102631.html";
                });
            };
            document.getElementById('mypage-my-posts-btn').onclick = function () {
                loadMyPosts(1);
            };
            document.getElementById('mypage-my-likes-btn').onclick = function () {
                loadMyLikes(1);
            };
        });
    };

    function loadMyPosts(page = 1) {
        getCurrentUser((userid, username) => {
            Promise.all([
                fetch('tp_main_202102631.php?action=get_posts&board=anonymous').then(res => res.json()),
                fetch('tp_main_202102631.php?action=get_posts&board=tips').then(res => res.json())
            ]).then(([anon, tips]) => {
                let myAnon = anon.posts.filter(post => post.author === username || post.author === userid);
                let myTips = tips.posts.filter(post => post.author === username || post.author === userid);

                const PAGE_SIZE = 10;
                let totalAnon = myAnon.length;
                let totalTips = myTips.length;
                let totalItems = totalAnon + totalTips;
                let totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
                let startIdx = (page - 1) * PAGE_SIZE;
                let endIdx = startIdx + PAGE_SIZE;
                let pagedAnon = myAnon.slice(startIdx, endIdx);
                let remaining = PAGE_SIZE - pagedAnon.length;
                let pagedTips = [];
                if (remaining > 0) pagedTips = myTips.slice(0, remaining);

                let html = `<h3 style="font-size:1.7em;font-weight:900;">내가 쓴 글</h3>`;
                [...pagedAnon, ...pagedTips].forEach(p => {
                    if (p.title) {
                        html += `<div class="mypage-list-card" onclick="showAnonymousDetail(${p.id})">
                            <div class="mypage-list-left">
                                <span class="mypage-list-title">${p.title.length>25?p.title.slice(0,25)+'...':p.title}</span>
                                <span class="mypage-list-date">${p.created||''}</span>
                            </div>
                            <span style="color:#888;font-size:0.97em;">${p.content}</span>
                        </div>`;
                    } else {
                        html += `<div class="mypage-list-card" onclick="showAnonymousDetail(${p.id})">
                          <div class="mypage-list-left">
                            <span class="mypage-list-title">${p.content.length>25?p.content.slice(0,25)+'...':p.content}</span>
                            <span class="mypage-list-date">${p.created||''}</span>
                          </div>
                        </div>`;
                    }
                });

                html += `<div class="board-pager">
                    <button id="mypage-posts-prevPageBtn" class="board-pager-btn" ${page == 1 ? 'disabled' : ''}>이전</button>
                    <span class="board-pager-info">${page} / ${totalPages} 페이지</span>
                    <button id="mypage-posts-nextPageBtn" class="board-pager-btn" ${page == totalPages ? 'disabled' : ''}>다음</button>
                </div>`;
                document.getElementById('mypage-list-box').innerHTML = html;
                if (document.getElementById('mypage-posts-prevPageBtn')) document.getElementById('mypage-posts-prevPageBtn').onclick = () => loadMyPosts(page-1);
                if (document.getElementById('mypage-posts-nextPageBtn')) document.getElementById('mypage-posts-nextPageBtn').onclick = () => loadMyPosts(page+1);
            });
        });
    }

    function loadMyLikes(page = 1) {
        loadLikes(() => {
            Promise.all([
                fetch('tp_main_202102631.php?action=get_posts&board=anonymous').then(res => res.json()),
                fetch('tp_main_202102631.php?action=get_posts&board=tips').then(res => res.json())
            ]).then(([anon, tips]) => {
                let likesSet = new Set(userLikes);
                let likedAnon = anon.posts.filter(post => likesSet.has(post.id));
                let likedTips = tips.posts.filter(post => likesSet.has(post.id));

                const PAGE_SIZE = 10;
                let totalAnon = likedAnon.length;
                let totalTips = likedTips.length;
                let totalItems = totalAnon + totalTips;
                let totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
                let startIdx = (page - 1) * PAGE_SIZE;
                let endIdx = startIdx + PAGE_SIZE;
                let pagedAnon = likedAnon.slice(startIdx, endIdx);
                let remaining = PAGE_SIZE - pagedAnon.length;
                let pagedTips = [];
                if (remaining > 0) pagedTips = likedTips.slice(0, remaining);

                let html = `<h3 style="font-size:1.7em;font-weight:900;">내가 좋아요한 글</h3>`;
                [...pagedAnon, ...pagedTips].forEach(p => {
                    if (p.title) {
                        html += `<div class="mypage-list-card" onclick="showAnonymousDetail(${p.id})">
                            <div class="mypage-list-left">
                                <span class="mypage-list-title">${p.title.length>25?p.title.slice(0,25)+'...':p.title}</span>
                                <span class="mypage-list-date">${p.created||''}</span>
                            </div>
                            <span style="color:#888;font-size:0.97em;">${p.content}</span>
                        </div>`;
                    } else {
                        html += `<div class="mypage-list-card" onclick="showAnonymousDetail(${p.id})">
                          <div class="mypage-list-left">
                            <span class="mypage-list-title">${p.content.length>25?p.content.slice(0,25)+'...':p.content}</span>
                            <span class="mypage-list-date">${p.created||''}</span>
                          </div>
                        </div>`;
                    }
                });

                html += `<div class="board-pager">
                    <button id="mypage-likes-prevPageBtn" class="board-pager-btn" ${page == 1 ? 'disabled' : ''}>이전</button>
                    <span class="board-pager-info">${page} / ${totalPages} 페이지</span>
                    <button id="mypage-likes-nextPageBtn" class="board-pager-btn" ${page == totalPages ? 'disabled' : ''}>다음</button>
                </div>`;
                document.getElementById('mypage-list-box').innerHTML = html;
                if (document.getElementById('mypage-likes-prevPageBtn')) document.getElementById('mypage-likes-prevPageBtn').onclick = () => loadMyLikes(page-1);
                if (document.getElementById('mypage-likes-nextPageBtn')) document.getElementById('mypage-likes-nextPageBtn').onclick = () => loadMyLikes(page+1);
            });
        });
    }

    window.deleteMyPost = function(board, id) {
        if (!confirm('정말로 삭제하시겠습니까?')) return;
        let fd = new FormData();
        fd.append("action", "delete_post");
        fd.append("board", board);
        fd.append("id", id);
        fetch('tp_main_202102631.php', {
            method: "POST",
            body: fd
        })
        .then(res => res.json())
        .then(data => {
            if (data.status === "success") {
                alert('삭제되었습니다!');
                if (board === "anonymous") showAnonymousList(1);
                else if (board === "tips") showTipsList(1);
            } else {
                alert(data.message || '삭제에 실패했습니다.');
            }
        });
    }

    document.querySelector('.nav-link[data-content="map"]').click();
});