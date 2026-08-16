import psycopg2

def check_db_details():
    host = "db.nsrzxamkqeunugowbezz.supabase.co"
    port = 5432
    database = "postgres"
    user = "postgres"
    password = r"Aigitech@61"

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
        
        # Check all triggers in the database
        cursor.execute("""
            SELECT event_object_table, trigger_name, action_statement
            FROM information_schema.triggers;
        """)
        print("Triggers:")
        for t in cursor.fetchall():
            print(t)
            
        # Check the auth.users table for the user ID in public.users
        cursor.execute("select id, email from auth.users where id = '5ee42a46-e91f-4b15-8ed8-8a122165e206';")
        print("\nAuth user matching public ID:")
        print(cursor.fetchall())

        cursor.close()
        conn.close()
    except Exception as e:
        print("Error checking DB:", e)

if __name__ == "__main__":
    check_db_details()
