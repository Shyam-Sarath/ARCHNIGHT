import psycopg2

def check_driver():
    host = "db.nsrzxamkqeunugowbezz.supabase.co"
    port = 5432
    database = "postgres"
    user = "postgres"
    password = r"Aigitech@61"
    
    email = "krishi2.2675@gmail.com"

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
        
        cursor.execute("select id, name, phone, email, role from public.users where email = %s;", (email,))
        print("public.users:", cursor.fetchall())
        
        cursor.execute("select id, email, phone, email_confirmed_at from auth.users where email = %s;", (email,))
        print("auth.users:", cursor.fetchall())

        cursor.execute("select * from public.drivers;")
        print("drivers:", cursor.fetchall())

        cursor.close()
        conn.close()
    except Exception as e:
        print("Error checking driver:", e)

if __name__ == "__main__":
    check_driver()
