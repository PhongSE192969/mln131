import type { Question } from '../types/game';

export const questionBank: Question[] = [
  {
    id: 'l1-q1', levelId: 'level-1', textbookReference: 'Chương 7, III.1, tr. 257–259', difficulty: 'easy',
    content: 'Xu hướng phổ biến về quy mô gia đình Việt Nam hiện nay là gì?',
    answers: [
      { id: 'l1-q1-a', text: 'Quy mô thu nhỏ, gia đình hạt nhân trở nên phổ biến' },
      { id: 'l1-q1-b', text: 'Gia đình ba, bốn thế hệ ngày càng chiếm ưu thế tuyệt đối' },
      { id: 'l1-q1-c', text: 'Quy mô và kết cấu gia đình hoàn toàn không thay đổi' },
    ],
    correctAnswerId: 'l1-q1-a', explanation: 'Gia đình đơn, hay gia đình hạt nhân gồm cha mẹ và con cái, đang phổ biến hơn; quy mô và số thành viên có xu hướng thu nhỏ.',
    realLifeExample: 'Nhiều hộ gia đình đô thị hiện gồm hai thế hệ cùng sống trong một căn hộ.',
    hint: 'Hãy nghĩ đến số thế hệ thường cùng sống dưới một mái nhà hiện nay.',
  },
  {
    id: 'l1-q2', levelId: 'level-1', textbookReference: 'Chương 7, phần mở đầu mục III và III.1, tr. 257–259', difficulty: 'easy',
    content: 'Nhóm yếu tố nào tác động mạnh đến sự biến đổi tương đối toàn diện của gia đình Việt Nam?',
    answers: [
      { id: 'l1-q2-a', text: 'Chỉ do sở thích riêng của từng gia đình' },
      { id: 'l1-q2-b', text: 'Kinh tế thị trường, công nghiệp hóa, hiện đại hóa, hội nhập và khoa học công nghệ' },
      { id: 'l1-q2-c', text: 'Chỉ do thay đổi thời tiết và điều kiện tự nhiên' },
    ],
    correctAnswerId: 'l1-q2-b', explanation: 'Kinh tế thị trường định hướng xã hội chủ nghĩa, công nghiệp hóa, hiện đại hóa, toàn cầu hóa, hội nhập và khoa học công nghệ cùng tác động đến gia đình.',
    hint: 'Nguyên nhân gắn với quá trình phát triển kinh tế, xã hội và công nghệ của đất nước.',
  },
  {
    id: 'l1-q3', levelId: 'level-1', textbookReference: 'Chương 7, III.1, tr. 258–259', difficulty: 'easy',
    content: 'Nhận định nào phản ánh đầy đủ tác động của quá trình gia đình thu nhỏ?',
    answers: [
      { id: 'l1-q3-a', text: 'Chỉ tạo thuận lợi, không phát sinh thách thức nào' },
      { id: 'l1-q3-b', text: 'Chỉ làm mất mọi giá trị của gia đình truyền thống' },
      { id: 'l1-q3-c', text: 'Tăng bình đẳng và riêng tư, nhưng có thể làm các thành viên xa cách và ít giao tiếp' },
    ],
    correctAnswerId: 'l1-q3-c', explanation: 'Quy mô nhỏ đề cao bình đẳng nam nữ và đời sống riêng tư, nhưng cũng có thể tạo khoảng cách, khó gìn giữ tình cảm và giá trị văn hóa truyền thống.',
    realLifeExample: 'Các thành viên có không gian riêng nhưng cần chủ động dành thời gian trò chuyện cùng nhau.',
    hint: 'Đáp án đúng phải thể hiện cả mặt tích cực lẫn thách thức.',
  },
  {
    id: 'l2-q1', levelId: 'level-2', textbookReference: 'Chương 7, III.2.a, tr. 259–260', difficulty: 'easy',
    content: 'Một cặp vợ chồng chủ động chọn thời điểm sinh con và số con phù hợp thể hiện biến đổi nào?',
    answers: [
      { id: 'l2-q1-a', text: 'Chức năng tái sản xuất con người được thực hiện chủ động, tự giác' },
      { id: 'l2-q1-b', text: 'Gia đình từ bỏ hoàn toàn chức năng tái sản xuất' },
      { id: 'l2-q1-c', text: 'Việc sinh con chỉ còn phụ thuộc vào phong tục cũ' },
    ],
    correctAnswerId: 'l2-q1-a', explanation: 'Thành tựu y học và kế hoạch hóa giúp gia đình chủ động, tự giác xác định số lượng con và thời điểm sinh con.',
    realLifeExample: 'Hai vợ chồng chuẩn bị sức khỏe, tài chính và thời gian chăm sóc trước khi sinh con.', hint: 'Từ khóa của mục này là “chủ động” và “tự giác”.',
  },
  {
    id: 'l2-q2', levelId: 'level-2', textbookReference: 'Chương 7, III.2.b, tr. 260–261', difficulty: 'medium',
    content: 'Bước chuyển đầu tiên của kinh tế gia đình được giáo trình nêu là gì?',
    answers: [
      { id: 'l2-q2-a', text: 'Từ kinh tế hàng hóa trở lại hoàn toàn tự cấp tự túc' },
      { id: 'l2-q2-b', text: 'Từ kinh tế tự cấp tự túc sang kinh tế hàng hóa' },
      { id: 'l2-q2-c', text: 'Từ đơn vị tiêu dùng sang không còn hoạt động kinh tế' },
    ],
    correctAnswerId: 'l2-q2-b', explanation: 'Kinh tế gia đình chuyển từ đơn vị khép kín sản xuất cho nhu cầu của mình sang sản xuất hàng hóa đáp ứng nhu cầu của người khác và xã hội.',
    realLifeExample: 'Một hộ không chỉ trồng rau để dùng mà còn chuẩn hóa sản phẩm để bán ra thị trường.', hint: 'Phân biệt sản xuất chỉ để dùng trong nhà với sản xuất để trao đổi.',
  },
  {
    id: 'l2-q3', levelId: 'level-2', textbookReference: 'Chương 7, III.2.c, tr. 261–262', difficulty: 'medium',
    content: 'Nội dung giáo dục gia đình hiện nay có xu hướng thay đổi như thế nào?',
    answers: [
      { id: 'l2-q3-a', text: 'Chỉ dạy ứng xử trong dòng họ, không cần kiến thức mới' },
      { id: 'l2-q3-b', text: 'Gia đình giao toàn bộ trách nhiệm giáo dục cho nhà trường' },
      { id: 'l2-q3-c', text: 'Kết hợp đạo đức, ứng xử với kiến thức khoa học và công cụ hội nhập thế giới' },
    ],
    correctAnswerId: 'l2-q3-c', explanation: 'Giáo dục gia đình vẫn coi trọng đạo đức, đồng thời hướng tới khoa học hiện đại và trang bị công cụ để con cái hòa nhập với thế giới.',
    realLifeExample: 'Cha mẹ phối hợp với nhà trường, cùng dạy kỹ năng số, trách nhiệm và cách ứng xử.', hint: 'Đáp án đúng không loại bỏ đạo đức truyền thống mà mở rộng thêm tri thức hiện đại.',
  },
  {
    id: 'l2-q4', levelId: 'level-2', textbookReference: 'Chương 7, III.2.d, tr. 262–264', difficulty: 'medium',
    content: 'Yếu tố nào ngày càng quan trọng đối với độ bền vững và hạnh phúc của gia đình hiện đại?',
    answers: [
      { id: 'l2-q4-a', text: 'Chỉ sự ràng buộc về nghĩa vụ giữa các thành viên' },
      { id: 'l2-q4-b', text: 'Sự hòa hợp tình cảm và hạnh phúc chính đáng của mỗi thành viên' },
      { id: 'l2-q4-c', text: 'Chỉ số tài sản mà gia đình sở hữu' },
    ],
    correctAnswerId: 'l2-q4-b', explanation: 'Ngoài trách nhiệm và nghĩa vụ, gia đình hiện đại còn cần sự hòa hợp tình cảm, hạnh phúc cá nhân và sinh hoạt tự do chính đáng của mỗi thành viên.',
    realLifeExample: 'Các thành viên lắng nghe, chia sẻ áp lực và hỗ trợ sức khỏe tinh thần cho nhau.', hint: 'Hãy chọn yếu tố đáp ứng nhu cầu tâm lý và duy trì tình cảm.',
  },
  {
    id: 'l3-q1', levelId: 'level-3', textbookReference: 'Chương 7, III.3, tr. 264–266', difficulty: 'medium',
    content: 'Vợ chồng cùng tạo thu nhập, chia sẻ việc nhà và bàn bạc quyết định thể hiện điều gì?',
    answers: [
      { id: 'l3-q1-a', text: 'Bình đẳng và cùng chia sẻ quyền quyết định giữa vợ chồng' },
      { id: 'l3-q1-b', text: 'Mọi quyền lực bắt buộc chỉ thuộc về người chồng' },
      { id: 'l3-q1-c', text: 'Gia đình không cần người chịu trách nhiệm' },
    ],
    correctAnswerId: 'l3-q1-a', explanation: 'Bên cạnh mô hình người chồng làm chủ, gia đình hiện nay còn có mô hình người vợ làm chủ và hai vợ chồng cùng làm chủ.',
    realLifeExample: 'Hai vợ chồng cùng thống nhất kế hoạch tài chính, chăm sóc con và phân chia việc nhà.', hint: 'Tình huống nhấn mạnh sự tham gia của cả hai người.',
  },
  {
    id: 'l3-q2', levelId: 'level-3', textbookReference: 'Chương 7, III.3, tr. 265–266', difficulty: 'medium',
    content: 'Những mô hình chủ gia đình nào cùng tồn tại trong gia đình Việt Nam hiện nay?',
    answers: [
      { id: 'l3-q2-a', text: 'Chỉ người chồng làm chủ gia đình' },
      { id: 'l3-q2-b', text: 'Người chồng, người vợ, hoặc cả hai vợ chồng cùng làm chủ' },
      { id: 'l3-q2-c', text: 'Chỉ người có tuổi cao nhất được làm chủ' },
    ],
    correctAnswerId: 'l3-q2-b', explanation: 'Giáo trình nêu ba mô hình cùng tồn tại: người chồng, người vợ, và cả hai vợ chồng cùng làm chủ gia đình.', hint: 'Không còn chỉ một mô hình quyền lực duy nhất như trong gia đình truyền thống.',
  },
  {
    id: 'l3-q3', levelId: 'level-3', textbookReference: 'Chương 7, III.2–III.3, tr. 263–266', difficulty: 'medium',
    content: 'Trước mâu thuẫn lợi ích giữa các thế hệ, hướng xử lý phù hợp là gì?',
    answers: [
      { id: 'l3-q3-a', text: 'Buộc thế hệ trẻ luôn từ bỏ mọi nhu cầu cá nhân' },
      { id: 'l3-q3-b', text: 'Tách biệt hoàn toàn các thế hệ để tránh trao đổi' },
      { id: 'l3-q3-c', text: 'Hình thành chuẩn mực mới, hài hòa lợi ích giữa các thành viên và xã hội' },
    ],
    correctAnswerId: 'l3-q3-c', explanation: 'Những biến đổi hiện đại đòi hỏi chuẩn mực mới nhằm hài hòa lợi ích giữa các thành viên, các thế hệ, gia đình và xã hội.',
    realLifeExample: 'Cha mẹ và con cái trao đổi để cân bằng lựa chọn nghề nghiệp với trách nhiệm gia đình.', hint: 'Mục tiêu là dung hòa, không tuyệt đối hóa lợi ích của một phía.',
  },
  {
    id: 'l4-q1', levelId: 'level-4', textbookReference: 'Chương 7, III.4, phương hướng thứ nhất, tr. 266–267', difficulty: 'medium',
    content: 'Phương hướng đầu tiên trong xây dựng và phát triển gia đình Việt Nam là gì?',
    answers: [
      { id: 'l4-q1-a', text: 'Giảm vai trò của các cấp ủy và chính quyền đối với công tác gia đình' },
      { id: 'l4-q1-b', text: 'Tăng cường sự lãnh đạo của Đảng, nâng cao nhận thức xã hội về gia đình' },
      { id: 'l4-q1-c', text: 'Chỉ giao nhiệm vụ xây dựng gia đình cho từng cá nhân' },
    ],
    correctAnswerId: 'l4-q1-b', explanation: 'Cần tăng cường sự lãnh đạo của Đảng, tuyên truyền nâng cao nhận thức và đưa mục tiêu công tác gia đình vào chiến lược, kế hoạch phát triển.', hint: 'Phương hướng này bắt đầu từ vai trò lãnh đạo và nhận thức của toàn xã hội.',
  },
  {
    id: 'l4-q2', levelId: 'level-4', textbookReference: 'Chương 7, III.4, phương hướng thứ hai, tr. 267', difficulty: 'medium',
    content: 'Nội dung trọng tâm của phương hướng phát triển kinh tế – xã hội đối với gia đình là gì?',
    answers: [
      { id: 'l4-q2-a', text: 'Nâng cao đời sống vật chất, củng cố kinh tế hộ và hỗ trợ gia đình khó khăn' },
      { id: 'l4-q2-b', text: 'Chấm dứt mọi hình thức kinh tế hộ gia đình' },
      { id: 'l4-q2-c', text: 'Chỉ hỗ trợ những hộ đã có quy mô sản xuất lớn' },
    ],
    correctAnswerId: 'l4-q2-a', explanation: 'Phát triển kinh tế – xã hội phải góp phần ổn định kinh tế gia đình, hỗ trợ gia đình khó khăn và tạo điều kiện tiếp cận vốn, sản xuất.',
    realLifeExample: 'Hộ khó khăn được tiếp cận vốn phù hợp để chuyển đổi sản xuất và nâng cao thu nhập.', hint: 'Chọn giải pháp vừa nâng đời sống vừa hỗ trợ nhóm cần ưu tiên.',
  },
  {
    id: 'l4-q3', levelId: 'level-4', textbookReference: 'Chương 7, III.4, phương hướng thứ ba, tr. 267–268', difficulty: 'medium',
    content: 'Xây dựng gia đình Việt Nam hiện đại cần kết hợp những giá trị nào?',
    answers: [
      { id: 'l4-q3-a', text: 'Loại bỏ toàn bộ truyền thống để chỉ tiếp nhận cái mới' },
      { id: 'l4-q3-b', text: 'Giữ nguyên mọi tập quán cũ, không tiếp nhận tiến bộ' },
      { id: 'l4-q3-c', text: 'Kế thừa giá trị truyền thống tốt đẹp và tiếp thu tiến bộ của nhân loại' },
    ],
    correctAnswerId: 'l4-q3-c', explanation: 'Cần duy trì nét đẹp có ích, khắc phục hủ tục và kết hợp giá trị truyền thống tốt đẹp với giá trị tiên tiến của gia đình hiện đại.',
    realLifeExample: 'Giữ tinh thần hiếu nghĩa, tương trợ nhưng thực hiện bình đẳng giới và tôn trọng lựa chọn cá nhân.', hint: 'Đáp án đúng là sự kết hợp có chọn lọc giữa truyền thống và hiện đại.',
  },
  {
    id: 'l4-q4', levelId: 'level-4', textbookReference: 'Chương 7, III.4, phương hướng thứ tư, tr. 268–269', difficulty: 'medium',
    content: 'Để nâng cao chất lượng phong trào xây dựng gia đình văn hóa cần chú ý điều gì?',
    answers: [
      { id: 'l4-q4-a', text: 'Chạy theo số lượng danh hiệu để đạt thành tích cao' },
      { id: 'l4-q4-b', text: 'Tiêu chí thiết thực; bình xét công bằng, dân chủ và tránh hình thức' },
      { id: 'l4-q4-c', text: 'Áp dụng tiêu chí khác nhau tùy ý cho từng gia đình' },
    ],
    correctAnswerId: 'l4-q4-b', explanation: 'Phong trào cần tiêu chí thống nhất, thiết thực, bình xét công bằng và dân chủ; phải tránh chạy theo thành tích không phản ánh thực chất.',
    realLifeExample: 'Cộng đồng đánh giá dựa trên đời sống hòa thuận, nghĩa vụ công dân và tinh thần tương trợ thực tế.', hint: 'Chất lượng thật quan trọng hơn số lượng danh hiệu.',
  },
];

export const questionsById = new Map(questionBank.map((question) => [question.id, question]));
