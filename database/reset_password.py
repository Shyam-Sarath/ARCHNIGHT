import psycopg2
import bcrypt

def reset_password():
    host = "db.nsrzxamkqeunugowbezz.supabase.co"
    port = 5432
    database = "postgres"
    user = "postgres"
    password = r"Aigitech@61"
    
    email = "krishi2.2675@gmail.com"
    new_password = "drivesg@75"

    print(f"Generating bcrypt hash for '{new_password}'...")
    salt = bcrypt.gensalt(rounds=10)
    hashed = bcrypt.hashpw(new_password.encode('utf-8'), salt).decode('utf-8')
    if hashed.startswith("$2b$"):
        hashed = "$2a$" + hashed[4:]

    try:
        conn = psycopg2.connect(
            host=host,
            port=port,
            database=database,
            user=user,
            password=password
        )
        conn.autocommit = True
        cursor = conn.cursor()
        
        # Check if auth user exists
        cursor.execute("SELECT id FROM auth.users WHERE email = %s;", (email,))
        row = cursor.fetchone()
        if not row:
            print(f"Error: Auth user with email {email} not found.")
            return
            
        user_id = row[0]
        
        # Update password in auth.users
        print(f"Updating password in auth.users for {email}...")
        cursor.execute(
            "UPDATE auth.users SET encrypted_password = %s WHERE id = %s;",
            (hashed, user_id)
        )
        
        # Also confirm the email and phone confirmation status in case it was reset
        cursor.execute(
            "UPDATE auth.users SET email_confirmed_at = NOW(), phone_confirmed_at = NOW() WHERE id = %s;",
            (user_id,)
        )
        
        print("Password updated successfully!")
        cursor.close()
        conn.close()
    except Exception as e:
        print("Error updating password:", e)

if __name__ == "__main__":
    reset_password()
