#
# app.py (版本 5 - 整合管理功能)
#
import os
from datetime import datetime
from flask import Flask, render_template, request, redirect, url_for, flash, abort # 新增 abort
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager, UserMixin, login_user, logout_user, current_user, login_required
from werkzeug.security import generate_password_hash, check_password_hash

# ... (App & DB Configuration 不變) ...
basedir = os.path.abspath(os.path.dirname(__file__))
app = Flask(__name__)
app.config['SECRET_KEY'] = 'a-very-secret-key-that-you-should-change'
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///' + os.path.join(basedir, 'family.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
db = SQLAlchemy(app)
login_manager = LoginManager(app)
login_manager.login_view = 'login'
login_manager.login_message = "請先登入以訪問此頁面。"

# --- Database Models (不變) ---
family_members = db.Table('family_members',
    db.Column('user_id', db.Integer, db.ForeignKey('user.id'), primary_key=True),
    db.Column('family_id', db.Integer, db.ForeignKey('family.id'), primary_key=True)
)

class User(UserMixin, db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    password_hash = db.Column(db.String(128))
    families = db.relationship('Family', secondary=family_members, lazy='subquery',
                               backref=db.backref('members', lazy=True))
    questions = db.relationship('Question', backref='author', lazy=True, cascade="all, delete-orphan")
    status_updates = db.relationship('StatusUpdate', backref='author', lazy=True, cascade="all, delete-orphan")
    comments_made = db.relationship('Comment', foreign_keys='Comment.author_id', backref='comment_author', lazy=True, cascade="all, delete-orphan")

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)
    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

class Family(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), unique=True, nullable=False)

class Question(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    text = db.Column(db.String(200), nullable=False)
    options = db.Column(db.String(300), nullable=False)
    is_default = db.Column(db.Boolean, default=False, nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    answers = db.relationship('Answer', backref='question', lazy=True, cascade="all, delete-orphan")

class StatusUpdate(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    timestamp = db.Column(db.DateTime, index=True, default=datetime.utcnow)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    answers = db.relationship('Answer', backref='status_update', lazy=True, cascade="all, delete-orphan")
    comments = db.relationship('Comment', backref='status_update', lazy=True, cascade="all, delete-orphan")

class Answer(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    value = db.Column(db.String(100), nullable=False)
    status_update_id = db.Column(db.Integer, db.ForeignKey('status_update.id'), nullable=False)
    question_id = db.Column(db.Integer, db.ForeignKey('question.id'), nullable=False)

class Comment(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    content = db.Column(db.Text, nullable=False)
    timestamp = db.Column(db.DateTime, index=True, default=datetime.utcnow)
    author_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    status_update_id = db.Column(db.Integer, db.ForeignKey('status_update.id'), nullable=False)


@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))

def create_default_questions_for_user(user):
    default_questions_data = [
        {'text': '今天心情如何？', 'options': '😄 開心,😊 平靜,😢 難過,😠 生氣,😥 疲憊'},
        {'text': '有好好吃飯嗎？', 'options': '✅ 是,❌ 否'},
        {'text': '有記得吃藥嗎？', 'options': '✅ 是,❌ 否,🤷 不適用'},
        {'text': '已經到家了嗎？', 'options': '✅ 是，安全到家,❌ 否，還在外面'}
    ]
    for q_data in default_questions_data:
        question = Question(text=q_data['text'], options=q_data['options'], is_default=True, author=user)
        db.session.add(question)

# ... (index, login, register, logout, dashboard, add_question 路由不變) ...
@app.route('/')
def index():
    if current_user.is_authenticated: return redirect(url_for('dashboard'))
    return redirect(url_for('login'))

@app.route('/login', methods=['GET', 'POST'])
def login():
    if current_user.is_authenticated: return redirect(url_for('dashboard'))
    if request.method == 'POST':
        user = User.query.filter_by(username=request.form['username']).first()
        if user and user.check_password(request.form['password']):
            login_user(user, remember=True)
            return redirect(url_for('dashboard'))
        else:
            flash('無效的使用者名稱或密碼', 'danger')
    return render_template('login.html')

@app.route('/register', methods=['GET', 'POST'])
def register():
    if current_user.is_authenticated: return redirect(url_for('dashboard'))
    if request.method == 'POST':
        username = request.form['username']
        if User.query.filter_by(username=username).first():
            flash('這個使用者名稱已經被註冊了。', 'warning')
            return redirect(url_for('register'))
        new_user = User(username=username)
        new_user.set_password(request.form['password'])
        db.session.add(new_user)
        family_name = request.form['family_name']
        family = Family.query.filter_by(name=family_name).first()
        if not family:
            family = Family(name=family_name)
            db.session.add(family)
        new_user.families.append(family)
        create_default_questions_for_user(new_user)
        db.session.commit()
        flash('註冊成功！我們已為您建立預設問題，您可以登入後自訂。', 'success')
        return redirect(url_for('login'))
    return render_template('register.html')

@app.route('/logout')
@login_required
def logout():
    logout_user()
    return redirect(url_for('login'))

@app.route('/dashboard', methods=['GET', 'POST'])
@login_required
def dashboard():
    if request.method == 'POST':
        new_update = StatusUpdate(author=current_user)
        db.session.add(new_update)
        for key, value in request.form.items():
            if key.startswith('question_'):
                question_id = int(key.split('_')[1])
                question = Question.query.filter_by(id=question_id, user_id=current_user.id).first()
                if question:
                    answer = Answer(value=value, status_update=new_update, question_id=question_id)
                    db.session.add(answer)
        db.session.commit()
        flash('狀態更新成功！', 'success')
        return redirect(url_for('dashboard'))
    questions = Question.query.filter_by(user_id=current_user.id).order_by(Question.is_default.desc(), Question.id).all()
    latest_update = StatusUpdate.query.filter_by(user_id=current_user.id).order_by(StatusUpdate.timestamp.desc()).first()
    return render_template('dashboard.html', questions=questions, latest_update=latest_update)

@app.route('/add_question', methods=['POST'])
@login_required
def add_question():
    question_text = request.form.get('question_text')
    question_options = request.form.get('question_options')
    if not question_text or not question_options:
        flash('問題和選項不能為空！', 'danger')
        return redirect(url_for('dashboard'))
    new_question = Question(text=question_text, options=question_options, is_default=False, author=current_user)
    db.session.add(new_question)
    db.session.commit()
    flash('自訂問題新增成功！', 'success')
    return redirect(url_for('dashboard'))

# 關鍵：將刪除問題的路由加回來
@app.route('/delete_question/<int:question_id>', methods=['POST'])
@login_required
def delete_question(question_id):
    question = Question.query.get_or_404(question_id)
    if question.author != current_user:
        abort(403)
    db.session.delete(question)
    db.session.commit()
    flash('問題已成功移除！', 'success')
    return redirect(url_for('dashboard'))

# ... (family, add_comment 路由不變) ...
@app.route('/family')
@login_required
def family():
    user_family = current_user.families[0] if current_user.families else None
    family_members_with_status = []
    if user_family:
        other_members = [m for m in user_family.members if m.id != current_user.id]
        for member in other_members:
            latest_update = StatusUpdate.query.filter_by(user_id=member.id).order_by(StatusUpdate.timestamp.desc()).first()
            family_members_with_status.append({'member': member, 'latest_update': latest_update})
    return render_template('family.html', family_members=family_members_with_status)

@app.route('/add_comment/<int:status_update_id>', methods=['POST'])
@login_required
def add_comment(status_update_id):
    status_update = StatusUpdate.query.get_or_404(status_update_id)
    comment_content = request.form.get('comment')
    if comment_content:
        new_comment = Comment(content=comment_content, author_id=current_user.id, status_update_id=status_update.id)
        db.session.add(new_comment)
        db.session.commit()
        flash('留言已新增！', 'success')
    return redirect(url_for('family'))

# --- Main Execution ---
if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    app.run(debug=True)