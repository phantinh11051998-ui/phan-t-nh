const materialReadings = {
  "1-1": {
    "title": "戶政事務所通知",
    "zh": "預約辦理結婚登記的民眾，若一方為外籍人士，請先致電確認應備文件。預約成功後，雙方仍須依約定時間親自到場。",
    "vi": "Thông báo hộ tịch. Nếu một bên là người nước ngoài, hãy gọi xác nhận giấy tờ cần chuẩn bị trước. Sau khi đặt lịch thành công, cả hai vẫn phải trực tiếp đến đúng giờ.",
    "prompt": "預約成功後，當事人還要做什麼？",
    "answer": "雙方親自到場",
    "distractors": [
      "只派一人到場",
      "等候上門服務",
      "取消原定時間"
    ],
    "explanation": "Thông báo dùng 雙方 và 親自 để chỉ rõ cả hai phải trực tiếp đến."
  },
  "1-2": {
    "title": "志工招募",
    "zh": "本館徵求週末展覽志工，工作內容包括接待訪客及介紹作品。即使沒有導覽經驗，只要願意參加培訓，也可以報名。",
    "vi": "Bảo tàng tuyển tình nguyện viên triển lãm cuối tuần để đón khách và giới thiệu tác phẩm. Người chưa có kinh nghiệm hướng dẫn vẫn có thể đăng ký nếu sẵn sàng tham gia tập huấn.",
    "prompt": "哪一位適合報名？",
    "answer": "願意受訓的初學者",
    "distractors": [
      "只想在平日服務的人",
      "拒絕接待訪客的人",
      "無法參加培訓且沒有經驗的人"
    ],
    "explanation": "即使…只要… nêu điều kiện cho người chưa có kinh nghiệm."
  },
  "1-3": {
    "title": "租屋廣告",
    "zh": "月租已包含管理費，但水電費依實際用量另計。屋內有冰箱與洗衣機，租客可使用公共電梯，但不得將腳踏車停在走廊。",
    "vi": "Tiền thuê tháng đã gồm phí quản lý. Điện nước tính riêng theo lượng dùng. Nhà có tủ lạnh và máy giặt. Người thuê được dùng thang máy chung và phải tránh để xe đạp ở hành lang.",
    "prompt": "哪項費用須另外支付？",
    "answer": "水電費",
    "distractors": [
      "管理費",
      "冰箱租金",
      "電梯使用費"
    ],
    "explanation": "另計 nghĩa là tính riêng. 管理費 đã nằm trong tiền thuê."
  },
  "2-1": {
    "title": "步道公告",
    "zh": "豪雨後，溪水暴漲，連接兩岸的木橋暫停通行。山腰步道仍開放，遊客須從東側入口進出。",
    "vi": "Sau mưa lớn, nước suối dâng mạnh nên cầu gỗ nối hai bờ tạm đóng. Đường mòn lưng chừng núi vẫn mở và khách phải ra vào từ lối phía đông.",
    "prompt": "遊客目前可以怎麼走？",
    "answer": "從東側入口走山腰步道",
    "distractors": [
      "直接過木橋",
      "沿溪床穿越",
      "從西側入口過橋"
    ],
    "explanation": "仍開放 xác nhận đường lưng chừng núi còn mở. Câu cuối chỉ rõ lối đi."
  },
  "2-2": {
    "title": "產地報告",
    "zh": "今年春雨比往年晚，茶農延後採收。雖然第一批到貨較遲，但雨量恢復後，茶葉品質與去年相近。",
    "vi": "Mưa xuân năm nay đến muộn nên nông dân lùi ngày hái trà. Lô đầu giao trễ, song khi lượng mưa hồi phục, chất lượng trà gần bằng năm ngoái.",
    "prompt": "這份報告指出什麼？",
    "answer": "採收時間延後",
    "distractors": [
      "今年停止種茶",
      "茶葉品質大幅下滑",
      "到貨時間提前"
    ],
    "explanation": "延後採收 nghĩa là dời việc thu hoạch muộn hơn."
  },
  "2-3": {
    "title": "減廢試辦",
    "zh": "便當店推出循環餐盒。顧客先付押金，七天內把清洗過的餐盒交回任何一家合作店，就能領回押金。",
    "vi": "Cửa hàng cơm hộp thử dùng hộp tái sử dụng. Khách đặt cọc trước, rửa hộp rồi trả tại bất kỳ cửa hàng đối tác nào trong bảy ngày để nhận lại cọc.",
    "prompt": "怎樣才能領回押金？",
    "answer": "依期限歸還洗過的餐盒",
    "distractors": [
      "只出示購買發票",
      "一定要到原店購買新餐點",
      "超過七天再歸還"
    ],
    "explanation": "七天內 và 清洗過 là hai điều kiện. Bất kỳ cửa hàng đối tác nào cũng nhận hộp."
  },
  "3-1": {
    "title": "公寓值日表",
    "zh": "本週由三樓住戶負責倒回收物。若輪值當天不在家，請提前和下一位住戶協調換班，並在公告欄更新姓名。",
    "vi": "Tuần này hộ tầng ba chịu trách nhiệm mang rác tái chế đi đổ. Nếu vắng nhà vào ngày trực, hãy đổi ca trước với hộ kế tiếp rồi cập nhật tên trên bảng tin.",
    "prompt": "輪值當天不能到場的人應怎麼做？",
    "answer": "先協調換班再更新公告",
    "distractors": [
      "把回收物放在樓梯間",
      "等下一週再通知",
      "自行刪除全部值日紀錄"
    ],
    "explanation": "提前 yêu cầu phối hợp trước. Bảng tin cũng phải phản ánh việc đổi ca."
  },
  "3-2": {
    "title": "徵才訊息",
    "zh": "職缺採固定月薪，另有依業績核發的獎金。公司提供教育訓練，試用期間也照常給薪。",
    "vi": "Vị trí trả lương tháng cố định và có thêm thưởng theo thành tích. Công ty có đào tạo và vẫn trả lương bình thường trong thời gian thử việc.",
    "prompt": "下列何者符合公告？",
    "answer": "試用期間也有薪水",
    "distractors": [
      "每月只領業績獎金",
      "培訓期間一律無薪",
      "獎金固定且與業績無關"
    ],
    "explanation": "照常給薪 cho biết quy định trả lương vẫn áp dụng khi thử việc."
  },
  "3-3": {
    "title": "選課提醒",
    "zh": "加退選截止後，系統不再接受更動。如果課程時間衝突，請在截止前先退掉一門，再選擇其他合適的課。",
    "vi": "Sau hạn thêm hoặc bỏ môn, hệ thống đóng chỉnh sửa. Nếu trùng lịch, hãy bỏ một môn trước hạn rồi chọn môn khác phù hợp.",
    "prompt": "兩門課時間重疊時，學生該怎麼辦？",
    "answer": "在截止前調整選課",
    "distractors": [
      "等期末再改",
      "同時保留兩門課",
      "請同學代為出席"
    ],
    "explanation": "截止前 là thời hạn được nhắc lại cụ thể cho trường hợp trùng lịch."
  },
  "3-4": {
    "title": "圖書館服務公告",
    "zh": "自助還書箱全天開放。不過，透過館際合作借來的書，仍須在櫃檯開放時間內交給館員。",
    "vi": "Hộp trả sách tự động mở cả ngày. Sách mượn liên thư viện vẫn phải giao cho nhân viên trong giờ mở quầy.",
    "prompt": "哪一類書要交給館員？",
    "answer": "透過館際合作借來的書",
    "distractors": [
      "當天才借的普通書",
      "所有外文書",
      "放在一樓的普通書"
    ],
    "explanation": "不過 mở đầu ngoại lệ dành cho sách mượn liên thư viện."
  },
  "4-1": {
    "title": "泳池通知",
    "zh": "為維護水質，週三上午暫停開放。原訂週三上午的團體課改到週五同一時段，自由入場的民眾可在週三下午再來。",
    "vi": "Hồ bơi tạm đóng sáng thứ Tư để bảo trì chất lượng nước. Lớp nhóm chuyển sang sáng thứ Sáu cùng khung giờ. Khách bơi tự do có thể quay lại chiều thứ Tư.",
    "prompt": "團體課改到什麼時候？",
    "answer": "週五上午",
    "distractors": [
      "週三下午",
      "週五下午",
      "週三上午"
    ],
    "explanation": "同一時段 giữ nguyên buổi sáng và chỉ đổi ngày sang thứ Sáu."
  },
  "4-2": {
    "title": "影展公告",
    "zh": "戶外場遇雨將移至室內。由於座位較少，已取票者優先入場；若仍有空位，再開放現場候補。",
    "vi": "Khi mưa, suất chiếu ngoài trời chuyển vào trong nhà. Do ít ghế, người đã lấy vé vào trước. Nếu còn chỗ mới nhận khách chờ tại chỗ.",
    "prompt": "候補觀眾何時可以入場？",
    "answer": "確認仍有空位後",
    "distractors": [
      "所有持票者入場前",
      "一下雨就可以入場",
      "活動結束後"
    ],
    "explanation": "若仍有空位，再… đặt điều kiện chỗ trống trước khi nhận khách chờ."
  },
  "4-3": {
    "title": "展覽策畫筆記",
    "zh": "策展人保留舊物表面的刮痕，並在旁邊播放居民的訪談錄音。她希望觀眾從日常物件看出不同世代的生活經驗。",
    "vi": "Người phụ trách triển lãm giữ nguyên vết xước trên đồ cũ và phát bản ghi phỏng vấn cư dân ngay bên cạnh. Cô muốn khách nhìn ra trải nghiệm sống của các thế hệ qua vật dụng thường ngày.",
    "prompt": "策展人安排錄音的主要目的為何？",
    "answer": "幫助觀眾理解物件背後的生活",
    "distractors": [
      "示範如何修補刮痕",
      "宣傳新產品的價格",
      "讓觀眾辨認錄音設備"
    ],
    "explanation": "Câu cuối nêu mục đích. Vật dụng và lời kể giúp hiểu đời sống các thế hệ."
  },
  "5-1": {
    "title": "料理筆記",
    "zh": "師傅先把豆腐壓乾，再用小火煎到表面金黃。醬汁最後才下鍋，避免久煮後味道過鹹。",
    "vi": "Đầu bếp ép ráo đậu phụ rồi áp chảo lửa nhỏ đến khi vàng mặt. Nước sốt cho vào cuối để tránh vị quá mặn khi nấu lâu.",
    "prompt": "為什麼最後才加入醬汁？",
    "answer": "避免味道過鹹",
    "distractors": [
      "讓豆腐含更多水",
      "縮短壓乾時間",
      "讓鍋子更快冷卻"
    ],
    "explanation": "避免 nêu điều cần tránh là sốt trở nên quá mặn do đun lâu."
  },
  "5-2": {
    "title": "餐廳訂位規則",
    "zh": "午餐每桌保留十分鐘。若預計晚到，請提前來電；店家會依現場候位情況決定是否延長保留時間。",
    "vi": "Bàn ăn trưa được giữ mười phút. Nếu dự kiến tới muộn, hãy gọi trước. Nhà hàng căn cứ vào tình hình khách đang chờ để quyết định có giữ bàn lâu hơn hay không.",
    "prompt": "如果客人知道可能遲到，應該怎麼做？",
    "answer": "提前打電話通知",
    "distractors": [
      "直接要求店家保留一小時",
      "預先到現場候位",
      "先取消所有同桌客人的訂位"
    ],
    "explanation": "請提前來電 là hành động khách cần thực hiện. Việc kéo dài thời gian do nhà hàng quyết định."
  },
  "6-1": {
    "title": "邀約訊息",
    "zh": "我週六上午要陪家人，沒辦法和你去看展。票可以換到週日下午；如果你那時有空，我們就在展館入口碰面。",
    "vi": "Sáng thứ Bảy mình phải ở cùng gia đình nên không thể đi xem triển lãm với bạn. Vé đổi được sang chiều Chủ nhật. Nếu bạn rảnh thì gặp nhau tại lối vào nhé.",
    "prompt": "寫訊息的人想做什麼？",
    "answer": "提議改時間看展",
    "distractors": [
      "取消展覽本身",
      "請對方退掉所有票",
      "改在週六上午見面"
    ],
    "explanation": "訊息 đề xuất một thời gian thay thế cụ thể là chiều Chủ nhật."
  },
  "6-2": {
    "title": "社團會議紀錄",
    "zh": "新方案獲得過半支持，先試行一個月。幹部月底收集成員的意見，下次會議再決定是否正式採用。",
    "vi": "Phương án mới được quá nửa ủng hộ và sẽ thử một tháng. Cuối tháng ban phụ trách thu ý kiến, rồi quyết định có chính thức áp dụng ở cuộc họp sau.",
    "prompt": "這項方案目前處於什麼階段？",
    "answer": "即將試行",
    "distractors": [
      "已正式永久採用",
      "已被否決",
      "尚未經過表決"
    ],
    "explanation": "先試行 nêu bước hiện tại. 正式採用 sẽ được quyết định sau."
  },
  "6-3": {
    "title": "社區活動指南",
    "zh": "分享會歡迎居民帶家鄉點心，但請標示主要食材。主持人也會安排時間，讓各組說明點心與地方節日的關係。",
    "vi": "Buổi giao lưu mời cư dân mang món ăn quê nhà và ghi rõ nguyên liệu chính. Người dẫn chương trình sẽ dành thời gian cho từng nhóm trình bày mối liên hệ giữa món ăn và lễ hội địa phương.",
    "prompt": "分享會為何安排各組發言？",
    "answer": "說明點心的文化背景",
    "distractors": [
      "評選售價最高的點心",
      "要求大家使用相同食材",
      "取消地方節日活動"
    ],
    "explanation": "Đoạn văn nói rõ các nhóm giải thích liên hệ giữa món ăn và lễ hội."
  },
  "7-1": {
    "title": "看診前的紀錄",
    "zh": "小宜發現肩膀在搬貨後特別痠，休息時較舒服。她把發作的時間、持續多久和加重的動作記下來，準備看診時給醫師參考。",
    "vi": "Tiểu Nghi thấy vai đặc biệt nhức sau khi chuyển hàng và đỡ hơn khi nghỉ. Cô ghi lại thời điểm, thời gian đau và động tác làm đau tăng để bác sĩ tham khảo khi khám.",
    "prompt": "小宜為何寫下這些資料？",
    "answer": "方便向醫師描述症狀",
    "distractors": [
      "決定替同事診斷",
      "證明休息毫無影響",
      "計算每日搬貨數量"
    ],
    "explanation": "給醫師參考 nêu người sử dụng và mục đích của bản ghi."
  },
  "7-2": {
    "title": "生活調整紀錄",
    "zh": "我原本在床上滑手機到半夜。改成睡前把手機留在客廳後，我比較容易放下手邊的事，也更能維持固定的就寢時間。",
    "vi": "Trước đây tôi lướt điện thoại trên giường đến nửa đêm. Sau khi tập để điện thoại ngoài phòng khách, tôi dễ dừng việc đang làm và giữ được giờ đi ngủ ổn định hơn.",
    "prompt": "作者改變了哪個習慣？",
    "answer": "睡前把手機放在客廳",
    "distractors": [
      "在床上繼續工作",
      "每天改用不同的鬧鐘",
      "半夜起床回訊息"
    ],
    "explanation": "改成 dẫn vào thói quen mới. Phần sau mô tả tác động của thay đổi."
  },
  "7-3": {
    "title": "診所掛號說明",
    "zh": "初診者請預留時間填寫基本資料。有原來的處方或用藥紀錄者，可一起交給醫師參考；預約成功者仍需到櫃檯報到。",
    "vi": "Người khám lần đầu nên dành thời gian điền thông tin. Ai có đơn cũ hoặc lịch sử dùng thuốc có thể đưa bác sĩ tham khảo. Người đã đặt hẹn vẫn cần báo có mặt tại quầy.",
    "prompt": "已預約的患者到了診所還要做什麼？",
    "answer": "到櫃檯報到",
    "distractors": [
      "直接離開",
      "重新選擇預約日期",
      "先到藥局領藥"
    ],
    "explanation": "仍需 báo hiệu yêu cầu vẫn áp dụng dù đã đặt hẹn."
  },
  "8-1": {
    "title": "步道行程通知",
    "zh": "山區午後常起霧，領隊把觀景行程排在上午。午餐後若能見度降低，團體將改走靠近遊客中心的短程路線。",
    "vi": "Chiều ở vùng núi thường có sương nên trưởng đoàn xếp lịch ngắm cảnh buổi sáng. Nếu sau bữa trưa tầm nhìn kém, đoàn đổi sang tuyến ngắn gần trung tâm du khách.",
    "prompt": "下午改走短程路線的條件是什麼？",
    "answer": "能見度降低",
    "distractors": [
      "上午提早抵達",
      "午餐菜色更換",
      "遊客中心延後開門"
    ],
    "explanation": "若 đánh dấu điều kiện tầm nhìn giảm. Khi ấy đoàn mới đổi tuyến."
  },
  "8-2": {
    "title": "離島交通公告",
    "zh": "因港區風浪增強，上午兩班船停駛。持票旅客可申請退票，也可在下午航班確認開航後改搭，座位依登記順序安排。",
    "vi": "Do sóng gió tại cảng mạnh lên, hai chuyến tàu buổi sáng ngừng chạy. Khách có vé được xin hoàn vé hoặc đổi sang chuyến chiều sau khi xác nhận tàu chạy. Chỗ ngồi xếp theo thứ tự đăng ký.",
    "prompt": "下午船班確認開航前，哪項選擇已有明文？",
    "answer": "申請退票",
    "distractors": [
      "保證取得下午座位",
      "直接登上午的船",
      "由工作人員免費安排住宿"
    ],
    "explanation": "退票 có thể xin ngay theo thông báo. Đổi sang tàu chiều còn phụ thuộc xác nhận mở chuyến."
  },
  "8-3": {
    "title": "轉機行程提醒",
    "zh": "兩段航班分開購買，抵達轉機機場後必須先領行李，再到另一家航空公司重新辦理報到。旅客應預留足夠的轉機時間。",
    "vi": "Hai chặng bay mua riêng nên tới sân bay nối chuyến phải lấy hành lý, sau đó làm thủ tục lại với hãng kia. Hành khách cần chừa đủ thời gian nối chuyến.",
    "prompt": "旅客抵達轉機機場後，首先要做什麼？",
    "answer": "領取行李",
    "distractors": [
      "直接登上下一班飛機",
      "到目的地飯店報到",
      "先取消第二段航班"
    ],
    "explanation": "先…再… xác định lấy hành lý trước khi làm thủ tục lại."
  },
  "9-1": {
    "title": "網購客服回覆",
    "zh": "如果收到的商品與訂單不符，請上傳商品和外箱照片。客服確認後會提供退回方式，請先保留原包裝。",
    "vi": "Nếu sản phẩm nhận được khác đơn đặt hàng, hãy tải ảnh sản phẩm và hộp ngoài. Sau khi kiểm tra, bộ phận hỗ trợ sẽ hướng dẫn cách gửi trả. Hãy giữ bao bì gốc trước.",
    "prompt": "客服希望顧客保留什麼？",
    "answer": "原包裝",
    "distractors": [
      "其他商品的收據",
      "網頁所有廣告",
      "購物車內的商品"
    ],
    "explanation": "請先保留原包裝 là yêu cầu trực tiếp ở cuối lời hồi đáp."
  },
  "9-2": {
    "title": "夜市付款說明",
    "zh": "本攤接受現金，也可用手機掃碼付款。若使用折價券，請在結帳前出示；付款完成後無法補用。",
    "vi": "Quầy nhận tiền mặt hoặc thanh toán bằng quét mã. Nếu có phiếu giảm giá, hãy đưa ra trước khi tính tiền. Thanh toán xong thì không thể áp dụng bổ sung.",
    "prompt": "什麼時候要出示折價券？",
    "answer": "結帳前",
    "distractors": [
      "付款完成後",
      "離開夜市時",
      "下次到攤位時"
    ],
    "explanation": "結帳前 là mốc cần chú ý. Câu cuối loại trường hợp dùng phiếu sau khi trả tiền."
  },
  "9-3": {
    "title": "百貨活動辦法",
    "zh": "活動期間，同一天在指定櫃位消費的發票可以合併。達到指定金額後，請於當天營業結束前到服務臺換領贈品。",
    "vi": "Trong đợt khuyến mại, hóa đơn cùng ngày ở các quầy chỉ định được cộng lại. Khi đủ số tiền quy định, hãy đến quầy dịch vụ nhận quà trước giờ đóng cửa trong ngày.",
    "prompt": "哪種情況符合換禮規則？",
    "answer": "當天指定櫃位的消費合計達標",
    "distractors": [
      "把上個月的發票一起計入",
      "在隔天閉店後辦理",
      "把任意店家的發票合併"
    ],
    "explanation": "Điều kiện đồng thời là cùng ngày, đúng quầy và đủ mức chi tiêu."
  },
  "10-1": {
    "title": "選系輔導筆記",
    "zh": "老師建議小芸除了看課程名稱，也要讀必修課的內容。她原本只在意校名，後來發現有些課程更符合自己想做的研究。",
    "vi": "Giáo viên khuyên Tiểu Vân xem cả nội dung môn bắt buộc bên cạnh tên các môn. Vốn chỉ để ý tên trường, cô dần nhận ra một số chương trình hợp với hướng nghiên cứu của mình hơn.",
    "prompt": "這段文字強調哪一點？",
    "answer": "應比較實際課程內容",
    "distractors": [
      "只要選名氣最大的學校",
      "必修課完全不重要",
      "只根據朋友的選擇決定"
    ],
    "explanation": "除了…也… cho thấy tên môn hay tên trường chỉ là một phần. Cần xem nội dung học thực tế."
  },
  "10-2": {
    "title": "課程制度公告",
    "zh": "本系學生須修完必修課，並依各自的興趣選修專題。專題的學分可以計入畢業總學分，但不能抵免必修課。",
    "vi": "Sinh viên khoa phải hoàn thành các môn bắt buộc và chọn chuyên đề theo sở thích. Tín chỉ chuyên đề được tính vào tổng tín chỉ tốt nghiệp nhưng không thay thế môn bắt buộc.",
    "prompt": "專題學分可以怎麼使用？",
    "answer": "計入畢業總學分",
    "distractors": [
      "抵免全部必修課",
      "代替入學資格",
      "轉為出席時數"
    ],
    "explanation": "可以計入 nêu cách sử dụng được phép. 不能抵免 giới hạn khả năng thay thế môn bắt buộc."
  },
  "10-3": {
    "title": "遠距會議通知",
    "zh": "視訊會議開始前請先測試麥克風。無法即時發言的人可以把提問打在聊天室，主持人將在簡報結束後統一回覆。",
    "vi": "Hãy thử micro trước khi họp video. Người không thể phát biểu trực tiếp có thể gõ câu hỏi vào khung chat. Người chủ trì sẽ trả lời chung sau khi thuyết trình xong.",
    "prompt": "不能即時發言的人可以怎麼做？",
    "answer": "在聊天室輸入問題",
    "distractors": [
      "等主持人關閉會議再發言",
      "請其他人退出聊天室",
      "暫停所有人的簡報"
    ],
    "explanation": "可以 đưa ra phương án thay thế cụ thể là nhập câu hỏi vào khung chat."
  }
};
