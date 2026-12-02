from datetime import datetime, timezone

from werkzeug.security import check_password_hash, generate_password_hash

from extensions import db


def utcnow():
    return datetime.now(timezone.utc)


class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(254), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    monthly_income = db.Column(db.Float, nullable=False, default=0)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)

    budgets = db.relationship("Budget", backref="user", cascade="all, delete-orphan")
    transactions = db.relationship("Transaction", backref="user", cascade="all, delete-orphan")
    savings_goals = db.relationship("SavingsGoal", backref="user", cascade="all, delete-orphan")

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    def to_dict(self):
        return {"id": self.id, "name": self.name, "email": self.email, "monthly_income": self.monthly_income}


class Category(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(40), unique=True, nullable=False)
    essential = db.Column(db.Boolean, nullable=False, default=False)

    budgets = db.relationship("Budget", backref="category", cascade="all, delete-orphan")
    transactions = db.relationship("Transaction", backref="category")


class Budget(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False, index=True)
    category_id = db.Column(db.Integer, db.ForeignKey("category.id"), nullable=False)
    month = db.Column(db.String(7), nullable=False, index=True)
    amount = db.Column(db.Float, nullable=False)
    __table_args__ = (db.UniqueConstraint("user_id", "category_id", "month", name="uq_budget_user_category_month"),)


class Transaction(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False, index=True)
    category_id = db.Column(db.Integer, db.ForeignKey("category.id"), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    date = db.Column(db.Date, nullable=False, index=True)
    description = db.Column(db.String(240), nullable=False)
    payment_method = db.Column(db.String(40))
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "amount": self.amount,
            "category": self.category.name,
            "date": self.date.isoformat(),
            "description": self.description,
            "payment_method": self.payment_method,
        }


class SavingsGoal(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False, index=True)
    name = db.Column(db.String(100), nullable=False)
    target_amount = db.Column(db.Float, nullable=False)
    current_amount = db.Column(db.Float, nullable=False, default=0)
    deadline = db.Column(db.Date, nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)

    def to_dict(self):
        progress = min(100, self.current_amount / self.target_amount * 100) if self.target_amount else 0
        return {
            "id": self.id,
            "name": self.name,
            "target_amount": self.target_amount,
            "current_amount": self.current_amount,
            "remaining_amount": max(0, self.target_amount - self.current_amount),
            "progress": round(progress, 1),
            "deadline": self.deadline.isoformat() if self.deadline else None,
        }


class FinancialAnalysis(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False, index=True)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)
    inputs = db.Column(db.JSON, nullable=False)
    outputs = db.Column(db.JSON, nullable=False)
    recommendations = db.Column(db.JSON, nullable=False)


class Recommendation(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False, index=True)
    analysis_id = db.Column(db.Integer, db.ForeignKey("financial_analysis.id"), nullable=False)
    text = db.Column(db.String(300), nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)


def seed_categories():
    defaults = [
        ("Food", True),
        ("Transportation", False),
        ("Shopping", False),
        ("Education", True),
        ("Entertainment", False),
        ("Bills", True),
        ("Healthcare", True),
        ("Other", False),
    ]
    for name, essential in defaults:
        if not Category.query.filter_by(name=name).first():
            db.session.add(Category(name=name, essential=essential))
    db.session.commit()
